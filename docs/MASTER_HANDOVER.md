# NeuroInsight AI — Complete master handover prompt

Continue from the existing NeuroInsight AI workspace. I am Kumar, the project owner. Harsh collaborates on backend development, ML integration, testing and documentation. Complete the remaining production integration and verify it using the connected infrastructure. Treat all status statements below as observations from the previous session. Check current state before changing anything.

## 1. Project information

- Repository https://github.com/sam300705/neuroinsight-ai
- Workspace /workspace/neuroinsight-ai
- Owner sam300705, production branch main
- Last verified main commit 5375626147e830b8fa5a8ece709141bcdfe04d75
- Frontend https://neuroinsight.us.ci
- Fallback https://neuroinsight-ai-inky.vercel.app
- Vercel project neuroinsight-ai, ID prj_0awzxghKhAX5OGbD9bukSmx6yvhC
- Vercel team sam300705s-projects, ID team_3QAYocB1rRj4vvT7xCGvQqWI
- Candidate API https://neuroinsight-v32.indiasouthcentral.cloudapp.azure.com

The Azure origin came from preview settings. Confirm that it is the intended production service and verify its live availability.

## 2. Main objective

Finish backend deployment, MySQL migration 0007, private storage, cleanup verification, production frontend API configuration and live end-to-end testing. The frontend build deployed successfully. Backend code was merged. Production backend, Node service, database and worker status still need evidence. Preserve existing work and avoid unrelated redesign or refactoring.

## 3. Architecture

React, TypeScript and Vite provide the bilingual frontend, MRI upload, classification results, confidence, segmentation visualization, research chatbot and derived PDF reports. The root vercel.json builds the Vite app into dist/public.

The Node.js application uses tRPC, Drizzle ORM and MySQL for authentication, ownership checks, scan history, derived artifacts, lifecycle management and recovery. Locate its actual production runtime separately.

Python FastAPI and Uvicorn handle validation, communication with a private v3.2 inference worker, classification, segmentation, model verification, review rules, signed reports, Groq explanations, offline FAQ fallback, private storage and retention. The frontend deployment alone does not establish that these components are running.

## 4. Completed GitHub work

PR #26 integrated backend v3.2 at 37aa086. The following PRs were updated against main in sequence and merged after successful verification. Do not repeat these merges.

| PR | Branch | Merge | GitHub Actions run |
|---|---|---|---|
| #30 | fix/audit-deps | 4b2722b | 51925980885 |
| #31 | fix/pdf-build-labels | 3f0069d | 52149438367 |
| #28 | fix/report-wording | bb8319d | 52149863861 |
| #29 | fix/groq-hindi-token-budget | a9099ac | 52150269319 |
| #27 | docs/post-merge-status | 5375626 | 52150604743 |

PR links use https://github.com/sam300705/neuroinsight-ai/pull/NUMBER
Run links use https://github.com/sam300705/neuroinsight-ai/actions/runs/RUN_ID
Check for newer commits and open PRs. Preserve local changes.

## 5. Changes already implemented

### #30 — dependency audit

mysql2 3.27.0, axios 1.23.0, pypdf 7.4.2 with constraint pypdf>=7.2.0,<8.0. Node and Python lockfiles were regenerated.

Pillow 13.0.0 had a temporary documented exception for CVE-2026-137940. The previous check found no newer fixed release and no application use of ImageMath. Review by 2027-01-31. Recheck the advisory and current releases, pin a verified fix when available, regenerate locks, remove the exception and rerun CI. Keep strict auditing.

    uv run --directory backend --locked --extra test pip-audit -r requirements.lock --strict --ignore-vuln CVE-2026-137940

See .github/workflows/verify.yml, docs/KNOWN_LIMITATIONS.md, backend/pyproject.toml, backend/requirements.lock, backend/requirements-test.lock and backend/uv.lock.

### #31 — PDF build identifiers

English labels read “Model build ID (derived from pinned source digest)” and “Preprocessing build (derived from pinned source digest)”. Hindi labels were updated too. These identifiers are derived from source_sha256 and appear only in the PDF. Preserve the strict JSON response schema.

The previous session fixed the mixed-case comparison in backend/tests/test_pdf_traceability.py. The merged assertion is

    assert not any("manifest id" in text.lower() for text in captured)

### #28 — report wording

The legend identifies the white region as a model-predicted 2D binary segmentation on black. It provides no physical measurement. Worker-down messages explain unavailability. Empty review results display “None” or “कोई नहीं”. Missing values retain unknown or unavailable wording. Report tests were added.

### #29 — Hindi chatbot

Groq sometimes returned json_validate_failed when Hindi JSON and reasoning exceeded the previous 400-token budget. GROQ_MAX_COMPLETION_TOKENS is now 1200. See backend/neuroinsight_api/research_assistant.py and backend/tests/test_groq_provider.py. Harsh reported a live Hindi response with source groq. Independently verify production behavior and fallback.

### #27 — documentation

docs/DECISIONS.md, docs/KNOWN_LIMITATIONS.md and docs/TEST_REPORT.md include D21–D26, post-merge status, testing evidence, limitations, pending operations and Hindi review. Harsh's documentation commit was cd29fdf. The merge retained both the Pillow exception and the new notes.

## 6. Report segmentation integration

client/src/lib/inferenceApi.ts already constructs the report body as follows.

    body: JSON.stringify({
      locale,
      analysis_receipt: analysis.analysis_receipt,
      ...(analysis.finding
        ? { segmentation_png_base64: analysis.finding.mask_png_base64 }
        : { grad_cam_png_base64: analysis.grad_cam_png_base64 ?? null }),
    }),

A temporary regression test verified that the analysis mask, distinct from the overlay, reaches the report request with the server-issued receipt. The temporary test was removed. Consider adding a permanent focused regression test. Preserve the legacy Grad-CAM path. Verify the live generated PDF separately.

## 7. Last local verification

Python backend 309 passed. Frontend and Node Vitest 303 passed across 55 files. Total 612 passed, zero failures. The temporary mask check was separate. One Starlette TestClient deprecation warning appeared. Use the repository's locked environment and current scripts. From the repository root, applicable commands include

    pnpm exec vitest run
    (cd backend && .venv/bin/python -m pytest -q)
    pnpm audit --prod --audit-level=high
    pnpm exec tsc --noEmit
    pnpm exec vite build

Rerun relevant checks after changes. Distinguish prior suite results from newly executed checks and live tests.

## 8. Vercel status

The last verified production frontend deployment was READY at 5375626147e830b8fa5a8ece709141bcdfe04d75.
Deployment ID dpl_FVWZa3DgH6Wi85BuRs4GfXmET2kL
https://vercel.com/sam300705s-projects/neuroinsight-ai/FVWZa3DgH6Wi85BuRs4GfXmET2kL

Both domains were verified in Vercel. PR #26 and all five subsequent PRs showed successful Vercel checks. Harsh mentioned a second preview approval. Check for a distinct outstanding request and confirm the intended project and commit. None was identified during the previous inspection.

## 9. Production frontend configuration gap

VITE_INFERENCE_API_BASE_URL pointed to the Azure candidate only on three preview branches

- codex/live-bilingual-chatbot
- codex/neuroinsight-glass-workspace
- codex/v32-research-workspace

No production value was visible. The frontend strips a trailing slash and uses an empty string when unset. Verify the backend, HTTPS, CORS and production origin first. Set the verified public API origin for production, rebuild and redeploy Vite, then inspect actual browser requests. Never publish database credentials, JWT secrets, API keys or signing secrets under VITE_*.

## 10. Remaining critical tasks

### A. Inspect and deploy the backend

The previous workspace returned “CONNECT tunnel failed, response 403” for Azure requests. That proxy error leaves server availability unknown. Recheck current network access and connected services.

Identify subscription, resource group, VM, OS, DNS, IP, deployed commit, checkout, systemd or Docker services, reverse proxy, TLS, worker, artifacts, resource capacity, storage and secret management. Preserve credentials and existing models. Record service state, backups and rollback steps. Deploy the latest reviewed code to the confirmed host. Verify health after deployment. Never fabricate artifacts, predictions or verification results.

Read docs/V32_HANDOFF.md, docs/DEPLOYMENT.md, docs/OPERATIONS_RUNBOOK.md, docs/ENVIRONMENT.md, docs/EXTERNAL_PREREQUISITES.md and backend/README.md. Inspect backend/neuroinsight_api/ including app.py, v32_worker.py, review_config.py, reporting.py, research_assistant.py, private_storage.py and retention.py.

### B. Verify the v3.2 worker

Inspect NEUROINSIGHT_PRIVATE, NEUROINSIGHT_HANDOFF and NEUROINSIGHT_V32_SOCKET. Confirm the current handoff instructions and working directory. The documented invocation from backend/ resembles

    "$NEUROINSIGHT_PRIVATE/runtime/bin/python" -m neuroinsight_api.v32_worker --models "$NEUROINSIGHT_HANDOFF/backend/models" --socket "$NEUROINSIGHT_PRIVATE/inference.sock"

Verify runtime dependencies, pinned model digests, loading, socket path and permissions, API communication, restart behavior, failure handling, resource use and boot configuration. Keep the worker private. If a model is unavailable or unverifiable, the application must report unavailability honestly.

### C. Apply production MySQL migration 0007

Inspect DATABASE_URL securely, drizzle.config.ts, drizzle/schema.ts, drizzle/meta/_journal.json, docs/MIGRATIONS.md and drizzle/0007_finding_metadata.sql. The migration is registered. Its three nullable additions are

    ALTER TABLE scan_records ADD rule_version varchar(20);
    ALTER TABLE scan_records ADD triggered_rules json;
    ALTER TABLE scan_records ADD class_scores json;

Confirm the production Node service uses the target database. Verify database identity, connectivity, migration journal, predecessors through 0006 and any partial or completed 0007 changes. Take a suitable backup or snapshot. Use the repository migration process once if needed. Verify column types, nullability, journal, reads, writes and preservation of existing records. Avoid destructive schema sync, table drops, history resets or blind SQL execution. If no production Node service or MySQL instance exists, establish the intended architecture before provisioning resources.

### D. Configure private storage

Review backend/neuroinsight_api/private_storage.py, retention.py, backend/tests/test_private_storage.py, backend/tests/test_retention.py, docs/PRIVACY_DATA_MAP.md and docs/STORAGE_ABSTRACTION.md. Set NEUROINSIGHT_PRIVATE outside the checkout and public web root. A possible location is /var/lib/neuroinsight/private if compatible with the host. Restrict ownership and permissions to appropriate service accounts. Verify storage namespaces and avoid exposing artifacts publicly. Keep models, secrets, runtime dependencies and permanent files outside the temporary cleanup scope. Check existing worker paths before changing the root.

### E. Verify live retention

retention.py uses RETENTION_SECONDS = 86400 and INTERVAL_SECONDS = 300. With private storage configured, app.py runs an initial sweep and repeats about every five minutes. Local tests covered expiration boundaries, abandoned writes, symlinks, startup, repeated sweeps, recovery after failure and stateless mode.

Use isolated synthetic artifacts in the supported namespaces. Verify a newly created object survives, an eligible expired object is removed, unrelated files stay untouched and links are never followed. Check scheduled execution, sanitized logs and recovery after a controlled restart. Avoid deleting real user data. A backdated test object can verify the expiration boundary immediately. Arrange a genuine elapsed-time observation after 24 hours plus a sweep interval if scheduling is available. Record timestamps and distinguish simulated expiry from elapsed-time evidence.

### F. Verify production chatbot

Inspect actual server-side Groq settings. Verify English and Hindi, source groq, valid structured JSON, 1200-token budget, timeouts, rate limits, safe fallback when unavailable, privacy and research disclaimers. Keep credentials server-side.

### G. Verify production PDF reports

Test English and Hindi PDFs through the live frontend. Check valid receipt, correct mask, white-region legend, derived build labels, empty review rows, unavailable worker, Hindi font rendering, layout, download, expiration, retry and invalid receipt rejection. Keep Hindi Draft status until a fluent reviewer approves the translation.

### H. Run browser and API acceptance checks

Check GET /health, GET /ready, GET /api/v1/model-info, POST /api/v1/analyze and POST /api/v1/report. Locate the chatbot route in the current code. Inspect status fields and capabilities because HTTP 200 may still indicate unavailable inference.

Use the real site on desktop and mobile. Check navigation, API origin, TLS, CORS, console errors, valid uploads, safe invalid-image rejection, worker responses, classification, confidence, review reasons, segmentation dimensions, outline toggle and separate Grad-CAM. Download both PDFs, test both chatbot languages, verify authentication, ownership and scan history where configured, and verify cleanup. Use synthetic or separately authorized fixtures. Do not expose private patient scans or locked evaluation data.

## 11. ML configuration

Decision D24 recorded the following values.

| Setting | Value |
|---|---|
| Low-confidence threshold, provisional | 0.90 |
| Mask uncertainty | 0.2564219832420349 |
| EfficientNetV2-S temperature | 0.605 |
| Mask pixel threshold | 0.4 |
| Minimum component fraction | 0.0005 |
| Presence gate | 0.3 |

Preserve 0.605 rather than substituting 0.567. Check review_config.py, docs/V32_HANDOFF.md, docs/DECISIONS.md, docs/MODEL_CARD.md and docs/KNOWN_LIMITATIONS.md. Preserve review rules and review_config_version logging unless independently validated changes are requested.

## 12. Scientific and medical limitations

This is a research prototype without clinical validation. It must not be presented as a diagnostic medical device. The curated 20-image check yielded 15 filename matches and five documented errors, IDs 00004, 00229, 00276, 00280 and 00394. This sample cannot establish general accuracy. Some high-confidence errors may evade manual review. Segmentation estimates do not establish physical dimensions. Confidence cannot establish clinical certainty. A no-tumor prediction cannot provide medical clearance. Preserve warnings, research-only positioning, review behavior and Hindi Draft status. Avoid fabricated performance claims.

## 13. Read before infrastructure changes

Root files
- README.md
- PROJECT_STATUS.md
- FINAL_HANDOVER.md
- MANUAL_GATES.md
- backend/README.md
- .github/workflows/verify.yml

Under docs/
- V32_HANDOFF.md
- DEPLOYMENT.md
- OPERATIONS_RUNBOOK.md
- ENVIRONMENT.md
- EXTERNAL_PREREQUISITES.md
- MIGRATIONS.md
- DECISIONS.md
- KNOWN_LIMITATIONS.md
- TEST_REPORT.md
- PRIVACY_DATA_MAP.md
- STORAGE_ABSTRACTION.md
- DEMO_CHECKLIST.md
- OPEN_GATES.md
- SECURITY_PRIVACY_EVIDENCE.md
- MODEL_CARD.md
- API_CONTRACT.md

Reconcile older deployment instructions with current code, newer v3.2 guidance and observed infrastructure.

## 14. Access and previous blockers

Previous working access included GitHub repository and PR management, Actions, Vercel projects, deployments and environment inspection, local checkout, Python virtual environment and Node dependencies. Azure administration, SSH, production MySQL, backend secrets and live Azure endpoint verification were unavailable. Recheck all connected services in the current session. Request only missing access through secure integrations, authenticated sessions or secret configuration. Never request private keys, tokens, database passwords or API keys in ordinary chat.

## 15. Execution order

1. Discover current repository state, PRs, production deployment, Azure connectivity, service topology, database, credentials and models.
2. Record rollback steps and backups. Verify migration history, storage paths, service configuration, runtime and digests.
3. Apply outstanding migration safely. Deploy the backend, start the worker, verify FastAPI and Node, HTTPS and CORS. Set the verified production API URL and redeploy the frontend.
4. Run automated tests, controlled live smoke tests, analysis, bilingual reports and chatbot, history, authentication and cleanup. Inspect logs and resource usage. Arrange elapsed-time retention verification.
5. Record deployment evidence, commits, test outcomes, remaining limitations and blockers. Update documentation accurately.

## 16. Working preferences

Work autonomously within the authorized task. Inspect first, use connected tools, preserve unrelated work, keep changes focused and prefer small tested PRs. Avoid repeated confirmations, duplicate infrastructure and substantial new costs without approval. Protect production data and credentials. Continue independent tasks while blocked elsewhere. Report genuine blockers with specific next steps. Communicate progress in simple Hinglish and write technical documentation in English.

## 17. Final deliverable

Return an evidence-based production readiness report. For each item, mark completed, locally verified, production verified, pending or blocked as appropriate.

- GitHub repository, five merges, Actions and outstanding preview approvals
- Vercel frontend and production API configuration
- Azure host, backend, Node service, worker and model artifacts
- TLS, HTTPS, CORS and browser requests
- Migration 0007, private storage and 24-hour retention
- MRI upload, inference, segmentation and review rules
- English PDF and Hindi Draft PDF
- English and Hindi chatbot provider and fallback
- Authentication, ownership and scan history where applicable
- Automated tests, security audit, documented exceptions and documentation

Include actual deployment links, commit IDs, dates, test results, redacted evidence, remaining risks and any pending observation time. A successful build or merge alone cannot establish production readiness.

Start by inspecting the integrated workspace and infrastructure. Continue the authorized remaining implementation and verification from the existing project. Do not repeat completed work.

END OF HANDOVER
