# Decisions log — NeuroInsight AI backend

Research prototype only. Not a medical device, not clinically validated, not for clinical use.
Each entry: decision, status, owner, source. "Open" means not yet decided.

| ID | Decision | Status | Owner | Source |
|---|---|---|---|---|
| D1 | Demo routes: `/api/v1/analyze`, `/api/v1/report`, `/api/v1/chat`. Blueprint `/api/v1/predictions` deferred | Decided 16 Dec 2026 | Kumar (frontend) | Kumar's reply |
| D2 | Error body follows the blueprint shape `{error:{code,message,message_key,request_id,retryable}}`. Top-level `detail` kept as legacy alias until the frontend migration is complete | Decided 16 Dec 2026 | Kumar, Harsh | Kumar's reply; `backend/neuroinsight_api/errors.py` |
| D3 | Synchronous responses for the demo. No `run_id` polling yet | Decided 16 Dec 2026 | Kumar | Kumar's reply |
| D4 | Frontend timeouts: analyze 45 s, report 30 s, chat 20 s | Decided 16 Dec 2026 | Kumar | Kumar's reply; `client/src/lib/inferenceApi.ts` |
| D5 | Classifier temperature is 0.605 (deployed EfficientNetV2-S, folds 0–2). 0.567 belongs to the nine-model ensemble and is recorded as overridden, not used | Decided (ML owner) | ML owner | Model Facts v2, section 1 |
| D6 | Class order is `glioma, meningioma, no_tumor, pituitary`. Never sorted alphabetically | Decided (ML owner) | ML owner | Model Facts v2; `configs/model-registry.json` |
| D7 | OR fusion and review rules `r1`: low confidence below 0.90; mask uncertainty above 0.2564 (caution on the mask only) | Decided (ML owner); thresholds provisional/descriptive | ML owner | Model Facts v2, section 3; `backend/neuroinsight_api/fusion_rules.py` |
| D8 | Area is reported as relative 2D area of the estimated head region in the slice. No mm, cm³ or volume | Decided | Harsh, ML owner | Blueprint 4.7; Model Facts v2 |
| D9 | Grad-CAM is labelled "qualitative classifier visualization", never a tumor boundary. Demo returns inline base64 (option A) | Decided 16 Dec 2026 | Harsh | Blueprint 4.6; `reporting.py`; `GradCamOverlay.tsx` |
| D10 | Private storage: random keys, fixed namespaces, root from `NEUROINSIGHT_PRIVATE` outside the repository. 50 MiB upload limit and 24-hour expiry for temporary files. Saved history is separate | Decided (S1, S2, S4) | Harsh, Kumar | `backend/neuroinsight_api/private_storage.py`; `docs/STORAGE_ABSTRACTION.md` |
| D11 | History and run persistence: Kumar's MySQL/Drizzle `scan_records` as single source of truth, or a separate Python database | Open | Harsh, Kumar | `drizzle/schema.ts` |
| D12 | PDF library is fpdf2 (Hindi works with the bundled Noto Sans Devanagari font and HarfBuzz shaping). `reportlab` was listed in `pyproject.toml` but never imported | Decided 18 Dec: keep fpdf2, reportlab removed | Harsh | `backend/pyproject.toml`; `reporting.py` |
| D13 | Chatbot providers (Groq, OpenAI, Gemini) are called server-side only. Keys come from environment variables. Raw MRI pixels are never sent | Decided | Harsh | Blueprint 4.10; `research_assistant.py` |
| D14 | v3.2 inference runs in a separate worker over a Unix socket. Windows returns 503 for inference | Decided | Harsh | `v32_worker.py`; `docs/V32_HANDOFF.md` |
| D15 | `cross-env` is a runtime dependency so `dev` and `start` run on Windows | Decided 16 Dec 2026 | Kumar | `package.json` |
| D16 | `cross-spawn` pinned to `>=7.1.1` through a pnpm override to clear audit advisories | Decided 16 Dec 2026 | Harsh | `package.json`; CI `pnpm audit` |
| D17 | Model artifacts, handoff ZIP and evaluation images stay outside the repository and are never committed | Decided | All | Blueprint 13; `docs/V32_HANDOFF.md` |
| D18 | Python 3.12 (matches the model environment) instead of the blueprint's suggested 3.11 | Decided | Harsh | `backend/pyproject.toml`; Model Facts v2 |
| D19 | Status names: keep `complete`, `low_confidence`, `unavailable`. Blueprint 4.5's `partial_result` and `analysis_failed` are not added. A failed component returns `unavailable` with HTTP 200 and an explicit component status, never "no tumor". `partial` exists only inside `fusion_rules.py` and is not emitted by the API. `incompatible` is listed in the contract but not emitted today | Decided 20 Dec 2026 | Harsh | `app.py`; `docs/API_CONTRACT.md` (status list, C8) |
| D20 | Blueprint deliverables `BACKEND_AUDIT.md` and `MODEL_HANDOFF.md` are not written. Their purpose is covered by `docs/V32_HANDOFF.md` (runtime, report, owner deployment), `docs/BRISC_AUDIT.md` (dataset audit), `docs/API_CONTRACT.md` Part D (manifest template) and `backend/neuroinsight_api/v32_artifacts.json` (file digests) | Decided 20 Dec 2026 | Harsh | `docs/V32_HANDOFF.md`; `docs/BRISC_AUDIT.md` |
| D21 | Upload limit 50 MB (code value kept; the blueprint's 10–15 MB example is not used) | Decided in PR #26 review (Kumar, S1) | Kumar | `app.py` upload limits; `docs/API_CONTRACT.md` |
| D22 | Eligible temporary files expire 24 hours after modification. The next successful sweep removes them. Saved account artifacts follow a separate lifecycle (S2). Storage root is `NEUROINSIGHT_PRIVATE`, outside the repository (S4) | Decided in PR #26 review (Kumar) | Kumar | `docs/PRIVACY_DATA_MAP.md`; `private_storage.py` |
| D23 | Model manifest ID and preprocessing version appear in the PDF only. They are derived from the pinned `source_sha256`, because the ML owner confirmed there is no official manifest ID or preprocessing version string. They are not in the JSON response, because the client analysis schema is strict | Decided 21 Dec 2026, confirmed by ML owner 23 Dec 2026 | Harsh | `review_config.py`; `reporting.py`; `docs/TEST_REPORT.md` |
| D24 | Runtime thresholds are the pinned pipeline values: low confidence 0.90 on calibrated confidence (provisional, from the nine-model OOF table), mask uncertainty 0.2564219832420349 (`uncertainty.txt`), temperature 0.605 (EfficientNetV2-S, not 0.567), mask pixel threshold 0.4, minimum component fraction 0.0005, presence gate 0.3. Logged per run with `review_config_version` | Confirmed by ML owner 23 Dec 2026 | Harsh | `backend/neuroinsight_api/review_config.py`; `docs/V32_HANDOFF.md` |
| D25 | Rule IDs, triggered rules and class scores are stored in the Node `scan_records` table (migration 0007, all nullable). Python stays stateless | Decided in PR #26 review (Kumar) | Kumar | `drizzle` migration 0007; D11 |
| D26 | The Hindi PDF keeps its Draft label until a fluent reviewer approves the translation | Decided in PR #26 review (Kumar) | Kumar, Harsh | `docs/HI_REVIEW_SHEET.md`; `reporting.py` |
| D27 | Chatbot providers are Groq (`openai/gpt-oss-120b`), OpenAI and Gemini, with an offline FAQ fallback. The blueprint's Anthropic provider is not used. The refusal guard runs before any provider call | Decided (implementation) | Harsh | `backend/neuroinsight_api/research_assistant.py`; D13 |
| D28 | The Node service targets MySQL through Drizzle for relational history. Production database identity, journal state and backup are unconfirmed. Harsh owns SQL verification and migration 0007 | Follows D11 and D25 | Kumar, Harsh | `drizzle/`; D11; D25 |
| D29 | Hindi and English PDFs are generated with fpdf2 and HarfBuzz shaping. The blueprint's WeasyPrint is not used | Decided 18 Dec 2026 | Harsh | `reporting.py`; D12 |
| D30 | Upload image checks: at least 96 px on the short edge, at most 4 megapixels, MIME and file-signature checks, and an MRI-like background check. The blueprint's 128 px minimum is not used | Decided (implementation) | Harsh | upload validation code; D21 |
| D31 | Blueprint drift to correct: its "SHA-256 open" line is out of date because digests are in `v32_artifacts.json`. Its manifest name `classifier_manifest.json` differs from `model_manifest.json` in the contract template. The name to use is not yet confirmed | Open | Harsh, Kumar | `backend/neuroinsight_api/v32_artifacts.json`; `docs/API_CONTRACT.md` Part D |

## Implementation notes for the research dashboard

- **D13 and Q3 (decided).** Ordinary questions send only the question, language and purpose. “Explain this result” opts into a single summary with selected derived fields. The client and provider boundary both exclude free-text uncertainty reasons. Keep review and uncertainty flags, exclude identifiers, files, raw scores by class, images and receipts. User text may reach a provider, so the UI warns against including personal information. See [chat fields](API_CONTRACT.md#post-apiv1chat).
- **D24.** The public research pipeline is v3.2. The historical EXP-005 threshold and evaluation figures apply only to that archived experiment. See [C11](API_CONTRACT.md) and [deployment evidence](PRODUCTION_READINESS.md).
- **D26.** No fluent reviewer has been confirmed. Hindi PDF output remains Draft.
