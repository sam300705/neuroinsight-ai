# Backend runbook - NeuroInsight AI

Research prototype for brain MRI decision support. Academic use only. Not a medical device. Outputs are not a diagnosis and must not be used for clinical decisions.

This runbook covers the FastAPI backend in `backend/`. The frontend and the Node service are covered in their own docs.

## 1. What runs where

| Part | Where it runs | Notes |
|---|---|---|
| FastAPI API (`neuroinsight_api.app:app`) | Linux or WSL, or the Docker image | Serves `/api/v1/*` on port 8000 |
| v3.2 inference worker (`neuroinsight_api.v32_worker`) | Linux or WSL only, on the host | Talks to the API over a Unix socket. Not inside the Docker image |
| Model files and handoff bundle | Outside the repository, in `NEUROINSIGHT_PRIVATE` | Never committed, never copied into the image |
| Scan history | Node service (MySQL, Drizzle `scan_records`) | Python keeps no history (see DECISIONS D11, D25) |

Windows cannot run v3.2 inference. The API returns 503 for inference there (DECISIONS D14).

## 2. Private folder layout

Keep these outside the repository. The app reads paths only from environment variables.

```
~/private-neuroinsight/
  backend.env              # secrets and settings, chmod 600, never committed
  inference.sock           # created by the worker
  handoff-v32/NeuroInsight_AI_Handoff/
    backend/models/        # 8 checkpoints (3 classifier, 5 segmenter)
  runtime/bin/python       # Python environment used by the worker
  perf/                    # local performance output, not committed
  fixture_images/          # local test images, not committed
```

Permissions: `chmod 600 ~/private-neuroinsight/backend.env`.

## 3. Environment variables (names only)

Never paste values into chat, tickets or commits. If a key is exposed, revoke it and create a new one.

| Variable | Purpose |
|---|---|
| `NEUROINSIGHT_PRIVATE` | Root of the private folder above. Keep it outside the repository |
| `NEUROINSIGHT_HANDOFF` | Path to the handoff folder that contains `backend/models` |
| `NEUROINSIGHT_V32_SOCKET` | Unix socket path shared by the API and the worker |
| `ANALYSIS_RECEIPT_SECRET` | Signs analysis receipts. Set once per session |
| `ANALYSIS_RECEIPT_TTL_SECONDS` | Receipt lifetime. Default 300 seconds. Receipts are single-use |
| `REPORT_FONT_HI` | Path to `NotoSansDevanagari-Regular.ttf` for the Hindi PDF |
| `GROQ_API_KEY`, `GROQ_MODEL` | Chatbot provider (Groq). Key is server-side only |
| `GROQ_MAX_COMPLETION_TOKENS` | Completion token cap. Set to 1200 (see section 8) |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Optional chatbot provider |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional chatbot provider |

Load them into the shell before starting anything:

```bash
set -a; source ~/private-neuroinsight/backend.env; set +a
```

The app reads only process environment variables. A value set in a file it never loads has no effect.

## 4. Start order

Always start the worker first, then the API.

### 4.1 Worker

```bash
cd ~/neuroinsight-v32
set -a; source ~/private-neuroinsight/backend.env; set +a
CUDA_VISIBLE_DEVICES=-1 TF_NUM_INTRAOP_THREADS=3 TF_NUM_INTEROP_THREADS=1 OMP_NUM_THREADS=3 \
  "$NEUROINSIGHT_PRIVATE/runtime/bin/python" -m neuroinsight_api.v32_worker \
  --models "$NEUROINSIGHT_HANDOFF/backend/models" \
  --socket "$NEUROINSIGHT_PRIVATE/inference.sock"
```

Leave this terminal open. Use a second terminal for the API.

### 4.2 API

```bash
cd ~/neuroinsight-v32/backend
set -a; source ~/private-neuroinsight/backend.env; set +a
uv run --locked uvicorn neuroinsight_api.app:app --host 127.0.0.1 --port 8000
```

## 5. Smoke checks

Run these after both processes start:

```bash
curl -s http://127.0.0.1:8000/health
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8000/ready     # 200 when the worker is up, 503 when it is down
curl -s http://127.0.0.1:8000/api/v1/model-info
```

Then one analysis with a local test image (do not commit the image):

```bash
curl -s -X POST http://127.0.0.1:8000/api/v1/analyze -F "mode=classification" -F "file=@/path/to/test.jpg"
```

The response includes an `analysis_receipt`. A report must use it within 300 seconds, with the exact `mask_png_base64` from the same analyze response.

## 6. Tests

```bash
cd ~/neuroinsight-v32/backend
uv sync --locked --extra test
uv run --locked --extra test pytest -q
uv run --locked --extra test pytest -q ../ml/tests
```

Expected on `main` at 0183b50: backend 309 passed, ml/tests 8 passed. Record the counts in `docs/TEST_REPORT.md` when you change them.

Parity against the ML owner's fixtures is not run in CI, because the fixtures and model files are private. It is run locally with the parity script. Report the result in `docs/KNOWN_LIMITATIONS.md` and the reference status in `docs/API_CONTRACT.md` Part D.

## 7. Docker image

```bash
cd ~/neuroinsight-v32/backend
docker build -t neuroinsight-api .
docker run --rm -p 8000:8000 --env-file ~/private-neuroinsight/backend.env neuroinsight-api
```

The image starts the API only. It has no v3.2 worker and no model files, so `/ready` returns 503 and inference is unavailable. This is expected. Run the worker on the host if you need inference.

## 8. Troubleshooting

| Symptom | Likely cause | Action |
|---|---|---|
| Worker: `Address already in use` | Old worker still running or socket file left behind | `pkill -f neuroinsight_api.v32_worker` and `rm -f "$NEUROINSIGHT_PRIVATE/inference.sock"`, then start the worker again |
| `/ready` returns 503 | Worker is down or socket path differs | Check the worker terminal and `NEUROINSIGHT_V32_SOCKET` |
| Report returns 422 | Receipt expired (over 300 s), already used, or the mask does not match | Run analyze again and send the exact `mask_png_base64` from that response |
| Report returns 429 or chat returns `RATE_LIMITED` | Rate limit: 20 per minute public, 10 per minute chatbot | Wait one minute |
| Chatbot falls back to offline FAQ | Provider error or timeout (12 seconds) | Check the key, model name and `GROQ_MAX_COMPLETION_TOKENS`. Do not set it higher than 1200 without testing the timeout |
| Groq HTTP 400 `json_validate_failed` | Completion tokens cut off by reasoning tokens | Keep `GROQ_MAX_COMPLETION_TOKENS` at 1200 |
| Hindi PDF fails with a font error | `REPORT_FONT_HI` missing or not a TTF file | Point it to `NotoSansDevanagari-Regular.ttf` |
| Upload rejected | Over 50 MB, under 96 px on the short edge, over 4 megapixels, wrong MIME or signature, or background not MRI-like | Use a valid JPEG or PNG scan (see DECISIONS D21 and D30) |
| `SERVICE_BUSY` (503) on analyze or report | Another analysis or report holds the single inference or report slot. The server waits 1.0 s, then rejects | Wait a few seconds and retry. The error body has `retryable: true`. Do not send parallel analyze requests from one client |
| Report returns 409 `CONFLICT` | The receipt was already used by an earlier report | Run analyze again for each report, including the second language |
| Worker command fails with a path starting `/runtime/bin/python` | `NEUROINSIGHT_PRIVATE` is not exported in the shell | Export `NEUROINSIGHT_PRIVATE` and `NEUROINSIGHT_HANDOFF` before starting the worker |
| Worker fails with `ModuleNotFoundError: neuroinsight_api` | Worker started from the repository root | `cd` into `backend/` first, then start the worker |
| Worker takes about 40 s to become ready | Model load (8 checkpoints) on CPU | Wait for the log line `neuroinsight-ai-v3.2 ready` before sending requests |
| `/ready` returns 503 after a worker restart | The API still holds the old worker connection | Restart the API after the worker shows `ready` |

## 9. Database migrations

Migrations belong to the Node service (Drizzle), not to this backend. Follow `docs/MIGRATIONS.md` exactly:

1. Confirm the target database from the Node service's secret binding. Never print the connection string.
2. Take a backup or snapshot first.
3. Run the read-only checks in `docs/MIGRATIONS.md`.
4. Do not edit the Drizzle journal by hand. Do not rerun a migration blindly if its history has diverged.

Migration 0007 adds three nullable columns. It is additive and safe to keep on rollback.

## 10. Rollback

1. Stop the API and the worker (Ctrl+C in each terminal).
2. Check out the previous release tag:
   ```bash
   cd ~/neuroinsight-v32
   git fetch --tags origin
   git switch --detach <previous-tag>
   ```
3. Restore the previous model bundle path only if the release changed it. Do not copy model files into the repository.
4. Start the worker, then the API, then run the smoke checks in section 5.
5. Do not drop database columns on rollback. Migration 0007 is additive, so its columns stay in place.

## 11. Retention and privacy

- Uploads and results in temporary storage are removed automatically after 24 hours (DECISIONS D22).
- Storage root is `NEUROINSIGHT_PRIVATE`, outside the repository.
- MRI images and patient data are not sent to any chatbot provider.
- The chatbot receives only the structured context packet, never raw images.

## 12. Related documents

- `docs/API_CONTRACT.md` - routes, status names and the manifest template
- `docs/KNOWN_LIMITATIONS.md` - current limits and open items
- `docs/MIGRATIONS.md` - database migration procedure
- `docs/DECISIONS.md` - decisions and blueprint drift
- `docs/TEST_REPORT.md` - test evidence
- `docs/V32_HANDOFF.md` - model handoff and owner deployment notes
