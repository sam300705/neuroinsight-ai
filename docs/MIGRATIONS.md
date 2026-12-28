# Database Migrations

Migrations are append-only and must be applied in repository order. Do not selectively apply a later artifact-lifecycle migration while omitting its predecessor/corrective migration.

## 0002 — ownership-scoped scans and idempotent artifacts

`0002_steady_rhodey.sql` changes scan identity to `UNIQUE(userId, scanId)`, enforces one artifact per `(scanRecordId, artifactType)`, and originally establishes user/scan/artifact foreign-key relationships.

## 0003 — bounded history cursor index

`0003_quick_catseye.sql` adds `scan_records_user_id_idx(userId, id)` for ownership-scoped newest-first cursor pagination.

## 0004 — durable artifact intents

`0004_equal_captain_flint.sql` creates `scan_artifact_intents` with operation ID, scan/user ownership context, attempted and displaced storage keys, `pending`/`committed`/`cancelled` state, cleanup status, retry count, timestamps, and indexes.

The original `0004` foreign keys cascade with the parent. That was insufficient for cleanup records that must survive a scan deletion long enough to erase an already-created provider object.

## 0005 — detachable cleanup bookkeeping

`0005_conscious_jocasta.sql` makes `scan_artifact_intents.scanRecordId` nullable with `ON DELETE SET NULL` and detaches intent `userId` from the users table so cleanup records can survive parent deletion.

That migration also temporarily detached the active scan→user relationship and made active artifact→scan references nullable/set-null. The final schema does **not** leave those active metadata relationships detached.

## 0006 — restore active metadata referential guards

`0006_restore_referential_guards.sql` is the mandatory correction after `0005`:

- `scan_records.userId → users.id` is restored with `ON DELETE RESTRICT`.
- `scan_artifacts.scanRecordId` becomes `NOT NULL` and references `scan_records.id` with `ON DELETE RESTRICT`.
- `scan_artifact_intents.scanRecordId` remains nullable/set-null intentionally.
- `scan_artifact_intents.userId` remains intentionally detached so cleanup can be completed after parent deletion.

### Preflight before applying 0006

Run these read-only checks first. Every query must return `0` before applying `0006`:

```sql
SELECT COUNT(*) AS null_artifact_parents
FROM scan_artifacts
WHERE scanRecordId IS NULL;

SELECT COUNT(*) AS missing_scan_parents
FROM scan_artifacts a
LEFT JOIN scan_records s ON s.id = a.scanRecordId
WHERE s.id IS NULL;

SELECT COUNT(*) AS missing_user_parents
FROM scan_records s
LEFT JOIN users u ON u.id = s.userId
WHERE u.id IS NULL;
```

If any count is non-zero, stop. Investigate and reconcile the orphaned metadata before altering constraints. Do not blindly delete or fabricate rows.

### Deployment order for an environment currently at 0003 or earlier

1. Take the environment's normal database backup/snapshot.
2. Run the three preflight queries above.
3. Apply `0004_equal_captain_flint.sql`.
4. Apply `0005_conscious_jocasta.sql`.
5. Apply `0006_restore_referential_guards.sql`.
6. Re-run the orphan preflight queries.
7. Verify and apply 0007 as described below.
8. Start the application and verify the artifact reconciliation worker can access the database and configured storage provider.
9. In non-production, perform a synthetic save → replace → download → delete → reconciliation exercise before relying on physical-erasure claims.

### Environment already on 0005

Do not roll back `0005`. Run the preflight checks, then apply `0006` and verify the resulting foreign keys/column nullability.

## 0007 — nullable finding metadata

Confirm the target against the deployed Node service's secret binding and managed database identity. Use an authenticated session without printing the connection string. These read-only checks assume the default Drizzle journal table.

```sql
SELECT DATABASE(), @@hostname, @@port;
SELECT id, hash, created_at FROM __drizzle_migrations ORDER BY created_at;
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'scan_records'
  AND COLUMN_NAME IN ('rule_version', 'triggered_rules', 'class_scores');
```

Compare timestamps with `drizzle/meta/_journal.json` and hashes with the committed SQL files. Confirm the 0006 constraints above. The 0007 timestamp is `1797859300512`. Expect nullable `rule_version varchar(20)`, `triggered_rules json` and `class_scores json`.

- If journal and columns already match, skip migration.
- If history diverges or only some changes exist, stop and reconcile with the database owner. MySQL DDL can commit between statements. Do not rerun blindly or edit the journal.
- If history matches through 0006 and all three columns are absent, record a recoverable snapshot and a baseline of existing record counts during a quiet window. With only 0007 pending, run `pnpm exec drizzle-kit migrate` once from the reviewed checkout using the Node service's target. This runs the migration stage of `db:push` without generating SQL.

Repeat the queries, compare existing counts before new writes, and confirm older records remain readable with null metadata. Use an isolated synthetic account to save and read all three fields and verify a second account cannot access the record. Roll back application versions together if needed. Retain additive columns and existing records. Coordinate any database restore separately to protect newer writes.

## Runtime invariant

Application deletion records durable cleanup work before owned metadata is removed. Physical provider deletion occurs outside the database transaction; failures remain retryable in `scan_artifact_intents`.

Database migration success does not prove storage-provider erasure. That remains a managed-integration verification gate in `MANUAL_GATES.md`.
