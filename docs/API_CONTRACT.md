# NeuroInsight AI — API Contract (DRAFT v0.1)

Status: DRAFT for Day 2 of the backend blueprint. Not frozen. Frontend owner and ML owner must review before it is treated as frozen.

Research prototype only. Not a medical device, not clinically validated, not for diagnosis or treatment decisions.

Base URL (local): `http://127.0.0.1:8000`. All versioned routes live under `/api/v1`.

## Part A — Current implemented contract (as of 2026-12-12)

### Operational endpoints

| Method | Path | Purpose | Success | Failure |
|---|---|---|---|---|
| GET | `/health` | Liveness | 200 `{"status":"ok","service":"neuroinsight-inference"}` | — |
| GET | `/ready` | Readiness (worker + shared controls) | 200 `{"ready":true,"reason":"..."}` | 503 `{"ready":false,"reason":"..."}` |
| GET | `/api/v1/model-info` | Safe model metadata list (no filesystem paths) | 200 `ModelInfo[]` | — |
| GET | `/api/v1/unsupported` | Placeholder for unavailable features | — | 501 |

### Analysis endpoints

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/v1/analyze` | multipart: `mode` (`classification` \| `segmentation`), `file` | `segmentation` mode returns an `unavailable` result today |
| POST | `/api/v1/classify` | multipart: `file` | Classification only |
| POST | `/api/v1/segment` | multipart: `file` | Always `unavailable` today (no verified NIfTI model installed) |

Upload rules (enforced in `upload_validation.py`): size limit `MAX_UPLOAD_BYTES`, pixel limit `MAX_IMAGE_PIXELS`, MIME and signature checks, Pillow decode, and an MRI-plausibility check based on chromatic pixel fraction. Accepted types: `image/png`, `image/jpeg`. NIfTI (`application/x-nifti`, `application/gzip`) is parsed by the validator but no segmentation model is wired yet. See Part C, item C6.

### `AnalysisResponse` (current)

Key fields:
- `request_id`, `scan_id`, `mode`, `status` (`complete` | `low_confidence` | `unavailable`; `incompatible` is listed but not emitted today, see D19), `model_version`, `processing_time_ms`
- `predicted_class` (`glioma` | `meningioma` | `pituitary` | `no_tumor` | null)
- `model_confidence_score` (0–1, or null), `calibrated` (bool), `uncertainty_reason`, `manual_review_recommended`
- `measurement`: `kind` (`unavailable` | `relative_area` | `physical_area` | `physical_volume`), `pixel_count`, `occupancy_percent`, `unit`, `metadata_confirmed`, `limitation`
- `grad_cam_url`, `grad_cam_png_base64`, `segmentation_mask_url`, `analysis_receipt` (signed, used by `/report`)
- `finding` (V32 finding: `class`, `confidence`, `final_label`, `tumor_detected`, `needs_review`, `review_reasons`, `mask_uncertain`, `mask_notes`, `image{width,height}`, `bbox`, `tumor_area_px`, `tumor_pct_of_image`, `tumor_pct_of_brain`, `mask_png_base64`, `overlay_png_base64`, `rule_version`, `triggered_rules`)
  - `rule_version`: fusion rule set version (currently `r1`).
  - `triggered_rules`: IDs of the branches behind the review flags, in the order the reasons were produced. `R1_LOW_CONFIDENCE`, `R2_NO_TUMOR_BUT_MASK`, `R3_TUMOR_BUT_NO_MASK`, `R4_MASK_UNCERTAIN`. A reason text that matches no rule appears as `R_UNMAPPED` (never dropped). Names differ from blueprint 4.5 (`triggered_by`) on purpose: the IDs are more specific than branch names.
  - The flags come from the handoff pipeline; these IDs only name the rule behind each flag. They are not a second decision.
  - Both fields are optional in the Node summary schema (`shared/v32Finding.ts`) so records saved before this change still parse.
- `warnings[]`, `limitations[]`

### `POST /api/v1/chat`

Request (`ChatRequest`, `extra=forbid`):
- `question` (1–600 chars), `language` (`en` | `hi`), `purpose` (`question` | `result_summary`)
- `predicted_class`, `model_version`, `combined_finding`, `outline_available`, `outline_uncertain`
- `model_confidence_score`, `calibrated`, `manual_review_recommended`, `grad_cam_available`, `uncertainty_reason`, `measurement_available`

Response (`ChatResponse`):
- `answer` (1–1200 chars), `source` (`offline_faq` | `openai` | `gemini` | `groq`), `category`, `medical_advice_refused`, `manual_review_reminder`, `disclaimer_required`, `safety_notice`

### `POST /api/v1/report`

Request (`ReportRequest`, `extra=forbid`):
- `analysis_receipt` (required, from a prior `/analyze` or `/classify` response)
- `grad_cam_png_base64`, `segmentation_png_base64` (optional)
- `locale` (`en` | `hi`, default `en`)

Response: `application/pdf` attachment.

Errors:
- 422 receipt invalid, expired, or mismatched
- 409 receipt already used (replay), or a report for this receipt is already being generated
- A failed report (500, or 503 for Hindi without a font) does not use up the receipt; retry with the same receipt
- 503 signing not configured, replay guard unavailable, or Hindi font not configured (`REPORT_FONT_HI`)
- 500 generation failed

### Error body (implemented 16 Dec 2026, approved by Kumar)

Every error response uses the blueprint shape, built by `backend/neuroinsight_api/errors.py`:

```json
{"error": {"code": "SERVICE_BUSY", "message": "...", "message_key": "error.service_busy", "request_id": "...", "retryable": true}, "request_id": "...", "detail": "..."}
```

`detail` is a legacy alias of `error.message`. It stays until the frontend has migrated and will then be removed. Codes in use: `INVALID_UPLOAD`, `UPLOAD_TOO_LARGE`, `REPORT_TOO_LARGE`, `INVALID_REQUEST`, `RATE_LIMITED`, `SERVICE_BUSY`, `SERVICE_UNAVAILABLE`, `NOT_FOUND`, `NOT_IMPLEMENTED`, `CONFLICT`, `INTERNAL_ERROR`. `retryable` is true for 429 and 503.

### `POST /api/v1/chat` errors

Upstream provider failure falls back to `offline_faq`. The client always gets a valid `ChatResponse`.

## Part B — Target contract from the blueprint (not implemented yet)

Blueprint section 6 proposes resource-style routes. Proposed, pending agreement with the frontend owner:

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/health` | Liveness |
| GET | `/api/v1/models` | Model manifest summary |
| POST | `/api/v1/predictions` | Start a full analysis; returns `run_id` and status |
| GET | `/api/v1/predictions/{run_id}` | Fetch stored result snapshot and component statuses |
| GET | `/api/v1/predictions/{run_id}/assets/{asset_type}` | `asset_type` ∈ `original`, `mask`, `overlay`, `gradcam` (authorized) |
| GET | `/api/v1/reports/{run_id}` | Generate or fetch report (`?language=`) |
| GET | `/api/v1/reports/{run_id}/download` | PDF download (authenticated or short-lived signed URL) |
| POST | `/api/v1/chat` | Run-scoped question (`run_id`, `message`, `language`) |
| GET | `/api/v1/predictions` | History list (stretch UI) |

Target error body (blueprint section 6):

```json
{
  "error": {
    "code": "INVALID_IMAGE",
    "message": "The uploaded image could not be decoded.",
    "message_key": "upload.invalid_image",
    "request_id": "uuid",
    "retryable": false
  }
}
```

Target rule: a missing component is never reported as "no tumor". The API returns `unavailable` (HTTP 200) with an explicit component status. `analysis_failed` is not used (D19).

## Part C — Decisions needed before freeze

| # | Item | Current | Blueprint | Owner | Recommended action |
|---|---|---|---|---|---|
| C1 | Route naming | `/analyze`, `/classify`, `/segment`, `/report` | `/predictions`, `/reports/{run_id}` | Backend + Frontend (Kumar) | Pick one. If the frontend already uses current names, keep them and add the blueprint routes as the next version |
| C2 | Error body | DONE 16 Dec: blueprint shape implemented; `detail` kept as legacy alias | `{error:{code,message,message_key,request_id,retryable}}` | Backend + Frontend | Approved by Kumar. Frontend `safeMessage` reads `error.message` first |
| C3 | Stored run / `run_id` | None (stateless, receipt-based) | `PredictionRun` persisted, retrievable by ID | Backend | Required for traceability. Day 9–10 (DB) |
| C4 | PDF library | fpdf2 (Hindi works with HarfBuzz shaping). Unused `reportlab` dependency removed 18 Dec | fpdf2 | Backend | Recorded as D12 in `docs/DECISIONS.md` |
| C5 | Temperature | T=0.605 (repo label, classifier v3.2) | Do not assume. Map each T to a checkpoint set. T=0.567 also appears in project notes | ML owner | Get the mapping in writing. Lock one value in the manifest |
| C6 | NIfTI input | Validator accepts NIfTI, no model | JPEG/PNG only until end-to-end tested | Backend | Disable NIfTI in `/analyze` and `/segment` until tested, or document it as unavailable |
| C7 | Area label | `measurement.kind = relative_area`, unit `percent` | "relative 2D slice area" only | Backend | Confirm all UI and PDF strings use this label |
| C8 | Status values | `complete`, `low_confidence`, `unavailable` emitted; `incompatible` listed but not emitted | Decided 20 Dec (D19): no `analysis_failed` | Backend | Closed. Component failures map to `unavailable` |
| C9 | Model manifest | `v32_artifacts.json` (`model_version`, `source_sha256`, `files`, `folds`) | `manifest_id`, class order, preprocessing version, TTA, temperature, thresholds, test fixtures | ML owner + Backend | Extend the template (Part D) |

## Part D — Model manifest template (draft, values unknown are BLOCKED)

```json
{
  "manifest_id": "neuroinsight-deploy-YYYYMMDD-v1",
  "status": "BLOCKED",
  "classifier": {
    "architecture": "EfficientNetV2-S",
    "framework": "tensorflow",
    "input_size_px": 320,
    "class_order": "BLOCKED: ML owner to confirm",
    "folds": "BLOCKED: list filenames",
    "sha256": "BLOCKED: fill from checkpoint files",
    "tta_views": ["identity", "horizontal_flip", "rotate_+5", "rotate_-5"],
    "temperature": "BLOCKED: confirm 0.605 vs 0.567 mapping",
    "preprocessing_version": "BLOCKED"
  },
  "segmenter": {
    "architecture": "U-Net / ResNet34",
    "framework": "pytorch",
    "input_size_px": 384,
    "folds": "BLOCKED: list filenames",
    "sha256": "BLOCKED",
    "threshold": "BLOCKED",
    "postprocessing_version": "BLOCKED"
  },
  "fusion_rule_version": "BLOCKED: exact OR rule from research integration code",
  "reference_fixtures": "BLOCKED: at least 5 known-good input/output pairs",
  "runtime": {
    "python": "3.12",
    "lockfile": "backend/uv.lock",
    "device": "cpu"
  }
}
```

Rules: no secrets, no patient data, no guessed values. A field marked BLOCKED keeps the model out of production.

## Part E — Open questions for the frontend owner

1. Do we keep the current route names for the demo, and add `/api/v1/predictions` later? (C1)
2. Can the frontend accept the blueprint error body? (C2)
3. Do you need `run_id` polling, or is synchronous response enough for the demo? (C3)
