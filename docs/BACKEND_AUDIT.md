# Backend audit (Day 1 snapshot)

Date: 2 January 2027
Basis: repository docs, verified test runs (to 29 December 2026), the Azure handover (30 December 2026) and the ML owner's Model Facts v2. Notebooks and checkpoints were not re-opened for this audit. Items marked "to verify" need a check before release.

## 1. Repository structure (backend/)

- `neuroinsight_api/app.py`: FastAPI routes, error handlers, readiness.
- `analysis_receipts.py`: signed receipts (TTL 300 s, single-use). Reports reserve, commit or release the receipt.
- `inference_execution.py`, `report_execution.py`: single-slot executors. Busy requests get 503 `SERVICE_BUSY`.
- `v32_worker.py`: inference worker over a Unix socket (Linux or WSL only).
- `v32_artifacts.json`: SHA-256 digests of the handoff artifacts.
- `review_config.py`: versioned review thresholds (`review-cfg-r1-v3.2`).
- `fusion_rules.py`: OR fusion, with golden-table tests.
- `visual_mapping.py`: Grad-CAM mapped back to the original image size.
- `reporting.py`: fpdf2 and uharfbuzz PDFs in English and Hindi. Hindi font from `REPORT_FONT_HI`.
- `research_assistant.py`: chatbot providers, `deidentified_context()`, `_provider_prompt()`.
- `offline_faq.py`: keyword FAQ fallback and the unsafe-question guard.
- `errors.py`: error codes and retryable statuses.
- Private storage module: random keys, 24-hour cleanup (name to confirm).
- `configs/model-registry.json`: class order.
- `Dockerfile`: API image only (D34).
- `tests/`: backend suite (311 passed on a fresh clone, 29 December 2026). `test_chatbot_adversarial.py` has 40 guarded cases and 20 expected failures. `test_report_number_format.py` covers number rounding.

## 2. Working features and evidence

| Feature | Evidence |
|---|---|
| Upload validation: 50 MB, 96 px short edge, 4 MP, MIME and signature, MRI background check | Tests; D21, D30 |
| Classifier: 3 EfficientNetV2-S folds, T = 0.605 | Parity 10/10 on SMP 0.6.0; handoff regression 8/8 |
| Segmenter: 5 U-Net ResNet34 folds, tau 0.4, gate 0.3, rho 0.0005 | Mask pixel mismatch 0 on all 7 new fixtures |
| Grad-CAM, 320 x 320 reference | Max diff 3.18e-6, correlation about 1.0 (7 new fixtures) |
| Review and fusion (OR rule, versioned config) | Golden tests; per-run log line |
| Relative 2D area | Implemented; denominator caveat in KNOWN_LIMITATIONS 4 |
| Bilingual PDF (English primary, Hindi Draft) | Tests; Draft footer on every Hindi page |
| Chatbot: Groq (`openai/gpt-oss-120b`) with OpenAI and Gemini adapters, offline fallback, 1200-token cap | Kumar's handover (30 December 2026) reports the chat privacy smoke check passed; D35 privacy rule |
| Rate limits: 20/min public, 10/min chat | Tests, including an end-to-end 429 case |
| `/ready`: 200 with worker, 503 without | 200 with worker verified on WSL (2 January 2027); 503 without worker verified on a fresh clone (29 December 2026) |
| Azure deployment | Kumar's report, 30 December 2026 (not independently verified) |

## 3. Broken or incomplete

- Migration 0007 is not applied. It waits on the production DB target and a backup (Kumar, Harsh).
- Asset routes are not served. Visualizations are inline base64 (D38).
- Reports use the signed receipt, not a stored snapshot (D39).
- Chat is not run-scoped (D40) and does not cite knowledge-base sections (D41).
- Grad-CAM is not in the classification PDF (D42).
- Hindi PDF text is not reliable for copy-paste (KNOWN_LIMITATIONS 23).
- The chatbot guard has 20 known gaps (`test_chatbot_adversarial.py`).
- `/segment` returns unavailable. NIfTI is not wired (KNOWN_LIMITATIONS 11).
- SHA-256 verification at worker startup: to verify in code.
- `model_manifest.json` is not created. Manifest ID is BLOCKED.
- Docker image build: verified on 2 January 2027 on WSL (Docker 29.1.3). The container runs as uid 1000 (app), /health returns 200, /ready returns 503 without the worker (expected, D34), and the Devanagari font is present at /app/fonts. Repeat the clean-clone Docker build on the release commit.

## 4. Model artifact inventory (from handoff records)

- Classifier: 3 EfficientNetV2-S fold checkpoints. Input 320 px. T = 0.605 (locked). Class order: glioma, meningioma, no_tumor, pituitary.
- Segmenter: 5 U-Net ResNet34 fold checkpoints. Input 384 px. Threshold and post-processing from the ML owner's facts.
- Mask uncertainty threshold 0.2564219832420349, from `uncertainty.txt`. Test-derived (D43).
- Low-confidence threshold 0.90. Provisional.
- SHA-256 digests match `v32_artifacts.json` (recorded 16 to 18 December 2026). Full per-file check to re-run before release.

## 5. Blocked inputs

- Official manifest ID. None exists; the "neuroinsight-deploy-v3.2" name is a placeholder.
- Classifier and segmenter weights SHA-256 in the manifest (API_CONTRACT Part D).
- Manifest file name: `model_manifest.json` or `classifier_manifest.json` (D31).
- E5 closure and SMP 0.5.0 label confirmation (ML owner).
- Labelled images for the 10 to 20 image label check. 8 local images gave 5/8 correct.
- Fluent Hindi reviewer: none found.
- Production DB target and backup (Kumar, Harsh).

## 6. Security review

Covered by tests or handover:
- Upload validation, rate limits, single-slot concurrency.
- Private storage at mode 0700. Random keys.
- Receipts are single-use and expire.
- No raw MRI sent to the LLM.
- CI blocks `.env` files.

Open:
- Asset access control (no asset routes yet).
- Log PII check (to verify).
- Chat retention policy (no chat is stored).
- Node-side authentication (Kumar).
- Error bodies without stack traces or paths (to verify).

Not claimed: HIPAA, GDPR, DPDP or medical-device compliance.

## 7. Test coverage

- Backend: 311 passed (fresh clone, 29 December 2026).
- ML: 8 passed.
- Frontend and Node: 310 (reported by Kumar).
- Parity: 10 of 10 full outputs.
- Chatbot adversarial: 40 guarded, 20 expected failures.
- Not covered: human localization review, load beyond 5 concurrent requests, GPU, report concurrency.

## 8. Blueprint deviations and where they are recorded

| Blueprint | Current choice | Record |
|---|---|---|
| PostgreSQL, SQLAlchemy, Alembic | Node MySQL with Drizzle. Python is stateless | D11, D25 |
| ReportLab | fpdf2 with uharfbuzz | D12, D29 |
| S3-compatible private bucket | Azure private storage | D37 |
| Asset routes | Inline base64 | D38 |
| `/predictions`, `/reports`, `/models` | `/analyze`, `/report`, `/model-info` | D1 |
| Immutable snapshot for reports | Signed receipt | D39 |
| Run-scoped chat | Not run-scoped | D40 |
| Docker Compose | API-only Docker image | D34 |
| Thresholds tuned on the test split (forbidden) | Test-derived values, recorded | D43 |
| Upload limit 10 to 15 MB | 50 MB | D21 |

## 9. Prioritised plan

P1, blocking:
1. Migration 0007, after Kumar confirms the DB target and backup.
2. Live acceptance: cleanup logs, synthetic scan, outline, both PDFs, bilingual chat.
3. ML owner: manifest fields and E5 closure.

P2, decisions and docs (no code):
1. Merge the open docs PRs (performance baseline, chat privacy, known limitations, runbook, blueprint gaps).
2. Decide D41 (chat citations) and D44 (area display).
3. Decide D32 (rules in Python or rules.yaml) and record D33 (streaming not implemented).

P3, code, only if needed:
1. Asset routes, if the frontend needs them.
2. Stored report snapshot, if run history is added.
3. Chat citations and run scoping.
4. Guard extension, with an over-refusal check first.

P4, release:
1. Tag, final TEST_REPORT, demo checklist.
2. Clean-clone rerun and Docker build verification.
