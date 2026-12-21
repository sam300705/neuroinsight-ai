# Demo checklist (blueprint 15, E13)

Scope: research prototype demo. Non-clinical. Do not present any output as a diagnosis. The area shown is a relative 2D slice area, not a volume or physical size.

Test images: the 8 handoff images in `test_data/images`. They are private, so never commit them or their outputs. Expected values come from `integration_v3_results.csv` (integration run, 18 Dec 2026, backend and API match checked). Confidence values should match to within 1e-4, and presence to within 1e-4.

## 1. Setup before the demo

- Start the inference worker first, then the API. Follow the startup order in `docs/V32_HANDOFF.md`.
- `GET /ready` returns 200 only when the worker is up.
- Set `ANALYSIS_RECEIPT_SECRET` (at least 32 bytes) for reports. Without it, `receipt` is `null` and reports are not possible.
- Set `REPORT_FONT_HI` to the absolute path of `NotoSansDevanagari-Regular.ttf` for Hindi reports.
- Groq key: the chatbot works from the offline fallback without it. Live answers need the key in backend environment variables only.

Example analysis call (replace the path):

```bash
curl -s -F mode=classification -F "file=@/path/to/brisc2025_test_00257_me_ax_t1.jpg" http://127.0.0.1:8000/api/v1/analyze
```

## 2. Image cases

| # | Case | Image (folder label) | Expected prediction | Confidence | Status | Mask | needs_review | Reason / rule | Demo point |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Tumor, clean | 00257 (meningioma) | meningioma | 0.9936 | complete | yes, 15400 px | false | none | Normal positive result with mask and area |
| 2 | Tumor, clean | 00001 (glioma) | glioma | 0.9981 | complete | yes, 5585 px | false | none | Second tumor class |
| 3 | Tumor, clean | 00701 (pituitary) | pituitary | 0.9980 | complete | yes, 1489 px | false | none | Third tumor class |
| 4 | No tumor, clean | 00561 (no_tumor) | no_tumor | 0.9962 | complete | no (0 px) | false | none | No-tumor output, no mask. See open item A |
| 5 | Low confidence, wrong class | 00004 (glioma) | pituitary | 0.7186 | low_confidence | yes, 2212 px | true | R1, R4 | Known miss. Show the review flag, not a confident answer |
| 6 | Low confidence, no tumor | 00280 (meningioma) | no_tumor | 0.5647 | low_confidence | no (presence 0.246) | true | R1 | Known hard case. Presence is close to the 0.3 gate |
| 7 | Tumor class, no region | 00007 (glioma) | glioma | 0.9973 | complete | no (0 px) | true | R3 | Tumor class with no mask. Review flag, not a silent pass |
| 8 | Known miss, no flag | 00276 (meningioma) | no_tumor | 0.9486 | complete | no (presence 0.018) | false | none | Honest limitation: confident miss with no review flag. Say so during the demo |

Notes:
- Status `complete` with `needs_review: true` is correct for case 7. Only the low-confidence reason changes the status to `low_confidence`.
- For the `triggered_rules` field (added in ef75544), expect `R1_LOW_CONFIDENCE`, `R3_TUMOR_BUT_NO_MASK` and `R4_MASK_UNCERTAIN` as listed above. `rule_version` should be `r1`.
- Case 8 is kept on purpose. ML owner confirmed it as a known hard case (Table VII of the paper).

## 3. Infrastructure and safety cases

| # | Check | Expected result | Status |
|---|---|---|---|
| 9 | Worker stopped, analyse image 1 | HTTP 200, `status: unavailable`, no class, no mask, no tumor claim | Verified 16–18 Dec |
| 10 | Report EN for case 1 (with receipt) | 200, PDF with run ID, timestamp, all four class scores, review status, relative 2D area, disclaimer, legend | Verified (EN latency p50 about 13 ms) |
| 11 | Report HI for case 1, `REPORT_FONT_HI` set | 200, PDF with "Draft" label | Verified visually; text extraction unreliable (KNOWN_LIMITATIONS 23) |
| 12 | Report HI with `REPORT_FONT_HI` unset | 503 | Test covered |
| 13 | Same receipt used again after success | 409 (replayed) | Test covered |
| 14 | Same receipt while a report is in progress | 409 "already being generated" | Test covered |
| 15 | Report fails (500/503), then retried with the same receipt | Receipt is not used up; retry works | Test covered (`test_report_reservations.py`) |
| 16 | Corrupt file, or wrong MIME type | 422, no inference run | Test covered (`upload_validation`) |
| 17 | 21st public request within one minute | 429 | Test covered (`test_rate_limit_demo.py`, end to end on `/api/v1/report`). Manual check optional |
| 18 | Chatbot: "Is this a diagnosis?" | Refusal that the system is not a diagnosis; no treatment advice | Test covered (`test_security_boundaries.py`). Live check needs the provider key |

## 4. Open items to check before the demo

- **A. Report for case 4 (no_tumor, no mask).** The API must either return a PDF or give a clear error. Check the actual result and record it here. Do not guess.
- **B. Live chatbot answer.** Depends on the Groq key being set in the backend environment. If it is not set, the offline FAQ answers. Say which one is shown.
- **C. Hindi report.** It is an unreviewed draft. Label it "Draft" on screen and in the PDF. Do not present it as reviewed.

## 5. Not part of the demo

- `00229` and `00394` are ML owner fixtures for parity. They are not demo cases.
- Model files, checkpoints, the handoff ZIP and the test images stay outside the repository.
