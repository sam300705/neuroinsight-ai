# Private storage abstraction — plan (DRAFT, Day 3–4)

Status: draft. No code yet. Related: blueprint sections 4.1 (upload), 4.9 (history and database), 8 (storage model), 9 (privacy).

## 1. Why

- Current backend is stateless. Uploads are read into memory, analysed, and discarded. The only persisted-looking artifact is the signed `analysis_receipt`.
- Day 8 (Grad-CAM and mask assets) and Days 9–10 (run metadata, PDF from snapshot) need files and records that outlive one request.
- Blueprint rules: random run ID, random storage key, original filename never used as a path, private storage, retention and cleanup policy, and the database keeps only opaque keys.

## 2. Requirements (from blueprint)

| # | Requirement | Source |
|---|---|---|
| R1 | Generate a UUID run ID and a random storage key for every upload | 4.1 |
| R2 | Never use the original filename in any storage path | 4.1 |
| R3 | Uploads, masks, overlays, Grad-CAM and PDFs stay private (no public URLs) | 4.1, 9 |
| R4 | Database stores only opaque storage keys, never raw image bytes | 8 |
| R5 | Retention limit and deletion or cleanup operation | 4.1, 4.9, 9 |
| R6 | Path-safe keys; no path traversal, no arbitrary file access | 9 |
| R7 | Storage backend can change (local disk now, object storage later) | 10 |

## 3. Proposed interface

```python
class PrivateObjectStore(Protocol):
    def put(self, key: StorageKey, data: bytes, media_type: str) -> StoredObject: ...
    def get(self, key: StorageKey) -> bytes: ...
    def delete(self, key: StorageKey) -> None: ...
    def exists(self, key: StorageKey) -> bool: ...
    def purge_expired(self, older_than: datetime) -> int: ...
```

- `StorageKey` is a validated value object. It is generated with `secrets.token_urlsafe` or `uuid4`, and its characters are limited to `[A-Za-z0-9_-]`. Anything else is rejected.
- `StoredObject` holds `key`, `media_type`, `sha256`, `size_bytes`, `created_at`. This is the record the DB stores (blueprint "Asset" entity).
- Default implementation: `LocalPrivateStore(root)`. `root` comes from an environment variable and must be outside the repository and outside any web-served folder. Files are written with restrictive permissions (on Windows the same rules apply through the directory ACL).
- Writes are atomic: write to a temp file in the same directory, then `os.replace`.

## 4. Layout

```
<NEUROINSIGHT_PRIVATE>/store/
  uploads/<storage_key>
  assets/<run_id>/<asset_type>-<storage_key>.png   # asset_type in original|mask|overlay|gradcam
  reports/<run_id>/<storage_key>.pdf
```

- `run_id` is a UUID. The original filename is never part of any path.
- `asset_type` is a fixed enum, not user input.

## 5. Retention

- Default retention for uploads and assets: configurable, for example 24 hours for the demo (`NEUROINSIGHT_RETENTION_HOURS`).
- `purge_expired()` is run by a CLI command (not a background thread for now), and it removes files and DB rows together. Logs record counts only.
- Final value is a decision for Kumar and the team (see section 7).

## 6. Test plan (to write with the code)

- Key generation: unique, path-safe, rejects `../`, absolute paths and separators.
- Original filename `../../evil.png` never appears in any stored path.
- Atomic write: a failed write leaves no partial file.
- Permissions: store root is not world-readable on Linux (checked with `os.stat`).
- Purge removes only expired objects and leaves others.
- Round trip: `put` then `get` returns identical bytes and sha256.

## 7. Decisions needed

| # | Decision | Options | Suggested |
|---|---|---|---|
| S1 | Upload size limit | 50 MB (current) vs 10–15 MB (blueprint example) | Confirm with Kumar. Blueprint says match frontend and deployment limits |
| S2 | Retention period for demo | 24 h / 7 days / manual only | 24 h for the demo |
| S3 | Whether uploads are stored at all for the demo | Store and purge / do not store (process in memory only) | Store only what Day 8–10 need: masks, overlays, report snapshot |
| S4 | Storage root location on the Windows demo machine | Outside repo, e.g. `C:\neuroinsight-private\store` | Confirm with Harsh |

## 8. Order of work (after decisions)

1. `StorageKey` and `LocalPrivateStore` with tests (section 6).
2. Wire upload path: validated upload gets `run_id` and `storage_key`. Keep current response shape unchanged for now (no contract change).
3. Config: `NEUROINSIGHT_PRIVATE` and retention settings, documented in `backend/README.md`.
4. Purge CLI and test.

No change to the public API in this step. Contract changes stay under `docs/API_CONTRACT.md` decisions C1–C3.
