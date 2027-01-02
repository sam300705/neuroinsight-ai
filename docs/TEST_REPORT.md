# Verification Report

**Current verification snapshot:** 2026-09-11  
**Scope:** non-clinical academic/research software only.

> **This system is not a medical diagnosis and must not replace a qualified radiologist.**

## Exact application-code baseline

Commit `e60272a44cb771624d4c1eff04336cb35843840f` passed GitHub Actions workflow run `34526092850` (#196) end to end.

| Gate | Result |
|---|---|
| TypeScript | `pnpm check` passed |
| Node/frontend/server tests | **260/260 passed** across 45 Vitest files |
| TypeScript selected coverage | **94.69% statements/lines, 80.52% branches, 100% functions** |
| Production build | passed |
| Initial JS bundle | **477,116 bytes**, below enforced 768,000-byte budget |
| Node production dependency audit | no known vulnerabilities |
| Corrupt-upload browser check | passed; submission blocked before inference |
| Accessibility | primary routes passed axe WCAG 2 A/AA plus keyboard skip-link checks |
| Repository raw-data/secret guard | passed |
| Python lock consistency | passed |
| FastAPI/support tests | **143/143 passed** |
| Python critical coverage | all configured per-module thresholds passed |
| ML/data tests | **8/8 passed** |
| Python dependency audit | no known vulnerabilities |
| Backend SBOM | generated and uploaded by CI |
| Backend container | built and passed credential-free `/health` smoke |

One backend test warning remains upstream/dependency-facing: the installed FastAPI/Starlette test stack warns that the current `httpx`-based TestClient compatibility path is deprecated. It does not fail the suite and is not used as an application-runtime success condition. Dependency changes should be made only against an official compatible stack rather than suppressing this warning blindly.

## Artifact lifecycle coverage

The TypeScript suite covers:

- owner-scoped artifact download/signing boundaries
- rejection of metadata keys outside the authenticated namespace
- incomplete legacy artifact denial
- durable cleanup intent creation before metadata deletion
- cleanup retry on provider failure
- bulk deletion using fresh transaction-locked artifact pointers
- stale-pending commit/cancel reconciliation
- concurrent-finalization preservation
- retry bookkeeping
- legacy `pending:` placeholder compatibility
- final schema/migration invariants for detachable cleanup intents versus protected active metadata
- non-overlapping recovery worker scheduling

## Model/service evidence

Mode A remains EXP-005. Its held-out fixed-split **image-level** accuracy `0.8099`, macro-F1 `0.8080`, and weighted-F1 `0.8110` remain academic evidence only. They are not patient-independent, external, diagnostic, or clinical performance claims.

The exact `e60272a` Vercel inference preview was `READY`. Fresh HTTP 200 probes passed for `/health`, `/ready`, and `/api/v1/model-info`; classification was available and segmentation unavailable. Report generation remained fail-closed without `ANALYSIS_RECEIPT_SECRET`.

No recent runtime errors or unresolved preview toolbar threads were observed during the final engineering pass.

## CI supply-chain follow-up

Commit `c675b4d1960f35518be466c1c7b896b54a2957d7` replaces the older Node-20-targeting action pins with exact commit SHAs for current Node-24-capable releases and pins the uv binary to `0.12.13`, the version already observed to pass the full matrix. This changes CI infrastructure only, not model/application runtime behavior.

## v3.2 backend verification (18 December 2026, WSL, CPU-only)

Scope: backend integration with the v3.2 handoff on one Linux (WSL) machine. Not a deployment, clinical or external validation.

| Check | Result |
|---|---|
| Handoff SHA-256 against `v32_artifacts.json` (all files) | ALL MATCH |
| Handoff regression check (`regression_check.py`) | PASS, 8/8 |
| API `/analyze` for the same 8 images (classification) | class, confidence and area match the regression output |
| Non-square mapping (640x400) | PASS: image, mask, overlay, area and bbox match the original size; Grad-CAM 640x400 |
| Backend pytest | 254 passed |
| Report EN and HI (signed receipt, mask bound) | HTTP 200 for all 8 images in the perf run; HI PDF checked visually |
| Analyze latency, warm (8 images x 3 runs) | p50 about 4.6 s, p95 about 4.7 s |
| Report latency, EN | p50 about 13 ms |
| Worker RSS | about 2 GB, roughly stable across the run (1988.8 to 1993.4 MB) |

Not verified in this pass: GitHub Actions on the new commits, the Docker container, other machines, GPU hosts, and the clean-machine setup from the README. Hindi copy-paste and text extraction are not reliable (KNOWN_LIMITATIONS 23).

## v3.2 golden parity and label check (20 December 2026, WSL, CPU-only)

Scope: the v3.2 worker compared with the ML owner's golden fixtures, plus a small folder-label check. Not clinical, external or patient-independent validation. Fixture images, masks and generated outputs are private and are not committed.

**Golden parity: 3/3 PASS** (`segmentation-models-pytorch==0.6.0` pinned; no downgrade needed).

| Fixture | Class prob max diff (raw / calibrated) | Seg prob max diff | Mask pixel mismatch | tumor_px (got / expected) | Grad-CAM max diff | Grad-CAM correlation |
|---|---|---|---|---|---|---|
| 00004 | 1.5e-7 / 1.9e-7 | 6.9e-6 | 0 | 2212 / 2212 | 2.4e-6 | 0.999999999998 |
| 00229 | 9.9e-9 / 2.0e-9 | 1.9e-6 | 0 | 1547 / 1547 | 8.0e-7 | 0.999999999999 |
| 00394 | 9.9e-9 / 8.8e-10 | 1.4e-6 | 0 | 3682 / 3682 | 4.8e-7 | 0.999999999999 |

Tolerances: class probabilities and segmentation probability 1e-4; Grad-CAM max diff 1e-3; Grad-CAM correlation at least 0.999. Input image SHA-256 values match the fixture JSON `sha256` fields.

**Folder-label check: 5/10 correct** on 10 test images. Labels are folder labels: the `true` column of `integration_v3_results.csv` for the first eight images, and the ML owner's confirmation for 00229 and 00394. Filename tags agree with these labels.

| Image | Folder label | Predicted | Confidence | Note |
|---|---|---|---|---|
| 00004 | glioma | pituitary | 0.72 | miss |
| 00229 | glioma | meningioma | 0.998 | miss; known hard case (ML owner) |
| 00276 | meningioma | no_tumor | 0.95 | miss; known hard case; presence 0.018, no mask, no review flag |
| 00280 | meningioma | no_tumor | 0.56 | miss; known hard case; presence 0.246, no mask, review flag set |
| 00394 | meningioma | glioma | 0.996 | miss; known hard case (ML owner) |

This set is not a random sample. Five of the ten images are known errors: three of the first eight, plus 00229 and 00394, which the ML owner selected as high-confidence errors. The 5/10 result therefore checks label mapping and sanity, not model accuracy. Model accuracy must come from the full test-set evaluation. The ML owner reports 18 errors in 1000 test images; this has not been verified here.

Backend predictions and confidences match the integration run for the eight CSV images, and the two fixture images match the parity run. The label-check script prints `OVERALL: FAIL` and exits with code 1 because it treats three or more label errors as a mapping warning. For this set, all five errors are the expected known cases, so the mapping is consistent.

**Receipt retry (report reservation):** a report that fails with 500 or 503 no longer uses up its analysis receipt. The receipt is reserved for 60 seconds while the PDF is built and committed only after success. A concurrent request for the same receipt gets 409 while the first one is in progress. Backend pytest after this change: 268 passed (14 new tests in `tests/test_report_reservations.py`, including the failed-build-then-retry flow). Local guard is process-only; with `REQUIRE_DISTRIBUTED_CONTROLS=true` the Upstash-backed reservation is used (KNOWN_LIMITATIONS 30).

**Hindi PDF:** rendered through fpdf2 with HarfBuzz shaping and the bundled Noto Sans Devanagari font. It remains an unreviewed draft (no Hindi reviewer); text extraction is still unreliable (KNOWN_LIMITATIONS 23).

Not verified in this pass: the Docker build. The Node clean-clone check is recorded below.

## Node clean-clone check (20 December 2026)

Fresh clone of `feature/backend-v32-integration` at `8b1be8c`, Node 22, pnpm 10.4.1 (the version pinned in `package.json`), run from a Linux sandbox rather than a Windows machine.

| Gate | Result |
|---|---|
| `pnpm install --frozen-lockfile` | passed |
| `pnpm check` (TypeScript) | passed |
| `pnpm test` | **295/295 passed** across 55 files |
| `pnpm build` | passed; main JS bundle 473.61 kB, below the 768,000-byte budget |

pnpm ignored the build scripts of `@tailwindcss/oxide` and `esbuild` during install; the build still succeeded. The test count differs from the `e60272a` baseline above because the branch has added tests since then.

## v3.2 follow-up verification (21 December 2026)

Scope: PR #25 follow-ups (status decision, audit docs, demo checklist, security map, Hindi review sheet). Non-clinical. Results below are from the sandbox run unless marked otherwise.

| Check | Result |
|---|---|
| Backend `pytest -q` (sandbox, after the rate-limit test) | **296 passed** (277 before the security-route check, plus 6 in `test_asset_routes_not_served.py`, plus 6 in `test_class_scores.py`, plus 3 in `test_pdf_traceability.py`, plus 3 in `test_review_config.py`, plus 1 in `test_rate_limit_demo.py`) |
| Backend `pytest -q` after the report wording fix (sandbox, branch `fix/report-wording`) | **299 passed** (296 plus 3 in `test_report_wording.py`). The EN legend test now checks the white-region caption; "Review reasons" and "Uncertainty status" show "None" when a finding has no reasons |
| Backend `pytest -q` (WSL, branch `f5aeb83`) | **289 passed** (WSL on `6fc4e0c` gave 283) |
| ML tests `pytest -q ../ml/tests` | **8 passed** |
| Node `pnpm check` (on `61d7df5` plus the status-decision docs; again after the class-score change in `5af2cb3`) | passed |
| Node `pnpm test` | **299 passed** (55 files) |
| Golden parity, 00004 / 00229 / 00394 | **3/3 PASS** (see the v3.2 golden parity section above) |
| Folder-label check, 10 images | **5/10 correct**. Mapping check on known hard cases, not an accuracy result |
| Model manifest ID and preprocessing version in the PDF (blueprint 4.8) | Added and tested (3 tests in `test_pdf_traceability.py`). Both are derived from the pinned `source_sha256` in `v32_artifacts.json`: manifest ID `neuroinsight-ai-v3.2/<12 hex>`, preprocessing `handoff-pipeline/<12 hex>`. The handoff pipeline has no version field of its own, so ML owner should confirm these identifiers. Not added to the JSON response (Node parse is strict) |
| Versioned review thresholds and per-run log (blueprint 4.5) | Added and tested (3 tests in `test_review_config.py`). `review_config.py` holds `REVIEW_CONFIG_VERSION = review-cfg-r1-v3.2`. Low-confidence 0.90 (pipeline `low_conf_thr` default) and mask uncertainty 0.2564219832420349 (`uncertainty.txt` `unc_flag_thr`, digest-pinned in `v32_artifacts.json`) are shared with `fusion_rules.py`. Each completed analysis logs one JSON line with request ID, model version, status, rule version and config version. The runtime flags come from the pinned pipeline; `fuse()` is a test reference kept in sync by the tests. Not checked: the integration notebook also contains `unc_flag_thr`; its value has not been compared |
| Rule IDs in the finding (`rule_version`, `triggered_rules`) | Added and tested. Flags unchanged. See `test_triggered_rules.py` |
| Four calibrated class scores in the finding and PDF (`class_scores`, blueprint 4.8) | Added and tested (6 tests in `test_class_scores.py`). Order glioma, meningioma, no_tumor, pituitary; 4 decimals; `null` when the pipeline gives no 4 values. Shown in the EN and HI PDF finding rows. Before this change `class_probs` never reached the API or the PDF |

Documents added in this round:

- `docs/DECISIONS.md` D19: status names stay `complete`, `low_confidence`, `unavailable`. Blueprint's `partial_result` and `analysis_failed` are not added.
- `docs/DECISIONS.md` D20: `BACKEND_AUDIT.md` and `MODEL_HANDOFF.md` are not written. `V32_HANDOFF.md`, `BRISC_AUDIT.md`, `API_CONTRACT.md` Part D and `v32_artifacts.json` cover their purpose.
- `docs/SECURITY_TEST_MAP.md`: each blueprint section 11 security item mapped to its test. Unauthorized asset access is covered by absence (no asset routes, checked by a test).
- `docs/DEMO_CHECKLIST.md`: 8 image cases and 10 infrastructure and safety cases. The cases have not all been run yet; open items A (no_tumor report without mask), B (live chatbot needs a provider key) and C (Hindi report is a Draft) are listed there.
- `docs/HI_REVIEW_SHEET.md`: 50 PDF report labels and 11 chatbot sections, English next to Hindi draft, for a fluent reviewer. Not yet reviewed.

Not verified in this pass:

- Docker build and `/health` smoke. Not run locally. CI is the check.
- Hindi report and chatbot wording. No reviewer yet. The Hindi PDF keeps its Draft label.
- Labelled images beyond 10 (target 20). Pending.
- Demo checklist cases 9 to 18 and open items A, B and C. Not run yet.

## Release boundary

Passing automated tests is not equivalent to production approval or clinical validation. Managed database migration execution, real authentication/signing secrets, physical storage deletion, distributed shared-state behavior, observability, merge/publication/promotion, and any clinical/external validation remain separately controlled gates in `MANUAL_GATES.md`.


## Post-merge status (23 December 2026)

- PR #26 merged into `main` (`37aa086`). Kumar reports CI, Docker `/health` smoke, clean `pnpm install --frozen-lockfile`, typecheck, tests and build all passed on Kumar's side.
- Backend on WSL at `0f97591`: `296 passed` (last verified before merge).
- Labelled-image check on 20 images, run 23 December 2026 on WSL (`parity_check.py --labels-root`, worker runtime, `main` at `37aa086`): **15/20 correct**. The five errors are the known hard cases (00004, 00229, 00276, 00280, 00394). Predicted class and confidence match `integration_v3_results.csv` for all 20 images (difference 0.0000 at four decimals). The script's gate (3 or more errors) reports `OVERALL: FAIL` by design; this is a mapping check on a small set, not a clinical accuracy result.
  Image sources: 10 local images; 6 from the BRISC 2025 test split (00284, 00344, 00371, 00412, 00490, 00983); 4 from the ML owner's list (00613, 00661, 00086, 00825).

### Labelled-image check, 20 images

| Image | True | Predicted | Confidence | Matches CSV |
|---|---|---|---|---|
| 00001 | glioma | glioma | 0.9981 | yes |
| 00004 | glioma | pituitary | 0.7186 | yes (known miss) |
| 00007 | glioma | glioma | 0.9973 | yes |
| 00086 | glioma | glioma | 0.9981 | yes |
| 00229 | glioma | meningioma | 0.9977 | yes (known miss) |
| 00257 | meningioma | meningioma | 0.9936 | yes |
| 00276 | meningioma | no_tumor | 0.9486 | yes (known miss) |
| 00280 | meningioma | no_tumor | 0.5647 | yes (known miss) |
| 00284 | meningioma | meningioma | 0.9932 | yes |
| 00344 | meningioma | meningioma | 0.9976 | yes |
| 00371 | meningioma | meningioma | 0.9975 | yes |
| 00394 | meningioma | glioma | 0.9961 | yes (known miss) |
| 00412 | meningioma | meningioma | 0.8947 | yes |
| 00490 | meningioma | meningioma | 0.9501 | yes |
| 00561 | no_tumor | no_tumor | 0.9962 | yes |
| 00613 | no_tumor | no_tumor | 0.9980 | yes |
| 00661 | no_tumor | no_tumor | 0.9979 | yes |
| 00701 | pituitary | pituitary | 0.9980 | yes |
| 00825 | pituitary | pituitary | 0.9983 | yes |
| 00983 | pituitary | pituitary | 0.9983 | yes |

## Performance baseline (29 December 2026, CPU)

- Commit: faef2b9 (main)
- Host: WSL2 on Windows laptop, CPU only (CUDA disabled)
- Dataset: 8 evaluation-split images (not committed)
- Single run per test. Not a load test.

### Sequential (warm)

| Operation | n | p50 | max |
|---|---|---|---|
| Analyze (classification) | 8 | 3.9 s | 4.6 s |
| Report, English | 8 | 17.8 ms | 24.5 ms |
| Report, Hindi | 8 | 139 ms | 181 ms |

Failures: 0 of 24 analyze calls and 16 report calls.

### Cold start

| Step | Time | Notes |
|---|---|---|
| Worker start to `ready` log line | 37.3 s | Model load (8 checkpoints), CPU |
| API start to `/ready` 200 | 1.4 to 1.9 s | Two runs, worker already running |
| First analyze after worker start | 4.2 s | Single image. Warm analyze on the same image: 3.8 s |

### Memory

- Worker RSS: about 1.97 GB, flat across the run.
- API RSS: 96 MB before, 115 MB after. Growth not investigated.

### Concurrency

- Inference runs in one slot (`max_concurrent=1`). A request waits up to 1.0 s for the slot, then gets HTTP 503 with code `SERVICE_BUSY`. The error is retryable.
- Observed with 5 parallel analyze calls: 1 succeeded (5.4 s), 4 returned 503 `SERVICE_BUSY` after about 1.0 s.
- Reports use a separate single slot with the same defaults. Not load-tested.
- Clients should retry 503 `SERVICE_BUSY` with backoff. See D36.

### Historical reference (pre-PR #40, 18 December 2026)

Older runs on code before PR #40, kept for comparison only: analyze warm p50 about 4.5 s; report EN p50 about 13 ms, HI p50 about 85 ms. These are not the current baseline.

