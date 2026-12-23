# Known limitations — NeuroInsight AI backend

Research prototype only. Not a medical device. Not clinically validated. Not for diagnosis or treatment.

## Model and evidence

1. **Calibration is only partly evidenced.** The fit of temperature 0.605 rests on a code comment in the notebook. The calibration script was not archived (Model Facts v2).
2. **Confidence is a temperature-scaled model score,** not accuracy and not clinical certainty.
3. **Segmentation has no reference masks in the handoff CSV.** Parity is checked per fixture against recorded values, not pixel-for-pixel against ground truth.
4. **Relative area uses an unvalidated heuristic head-region mask** (union with the tumor mask). BRISC 2025 has no brain-mask ground truth.
5. **Mask uncertainty threshold 0.2564 is test-derived and descriptive.** It is not a validated clinical cut-off.
6. **Low-confidence threshold 0.90 is provisional.**
7. **Pituitary and other classes are only as good as the training data.** Class-level performance is reported in the research paper, not re-evaluated here.
8. **Grad-CAM is a coarse classifier attribution map.** It is not a segmentation, a tumor boundary or proof of model reasoning.
9. **Single 2D slice only.** No 3D volume, no physical measurement, no tumor grade or stage.

## Inputs

10. **Upload checks are structural, not an MRI detector.** The "MRI plausibility" screen (chromatic fraction, background, intensity range) is a heuristic. It can reject valid scans and can accept some non-MRI images.
11. **Accepted formats:** PNG and JPEG for classification. NIfTI is parsed by the validator, but no segmentation model is wired, so `/segment` returns unavailable.
12. **Size limit is 50 MB** (blueprint suggests 10–15 MB). Still to confirm with the deployment and frontend (decision S1).

## Platform and runtime

13. **v3.2 inference needs Linux (Unix domain sockets).** On Windows the worker returns 503. Local demos on Windows show "no model result" by design.
14. **Real v3.2 inference is verified on one Linux (WSL) machine only.** The handoff hashes match `v32_artifacts.json`, the handoff's own regression check passes 8/8, and `/analyze` results match it for those 8 images. Grad-CAM and the full golden parity set (item 15) are not yet verified through the API. Other machines and the deployed environment still need the same checks.
15. **Golden fixtures are incomplete.** Only 8 BRISC images are described. The blueprint asks for at least 10 with all four classes, an empty-mask case, a disagreement case, a low-confidence case and a mask-uncertain case.
16. **Segmentation library version: the handoff pins `segmentation-models-pytorch==0.6.0`,** and the worker environment uses that pin. The manuscript still mentions 0.5.0. The ML owner should confirm the manuscript wording matches the version that produced the saved results.
17. **Checkpoint loading:** the notebook uses `torch.load(..., weights_only=False)`. The backend must verify SHA-256 hashes before any load, and must not load a checkpoint whose hash differs.
18. **Older `ml/classification` scripts use the label `notumor` and an older order.** They belong to the archived experiment and must not be used for the v3.2 pipeline.

## Storage, history and privacy

19. **No persistent run history yet.** Results are returned and not stored by the Python backend. History decision is open (D11).
20. **Local retention depends on a running scheduler.** Temporary objects expire after 24 hours. Verify the mount and cleanup logs on each deployment (D10).
21. **Reports are generated from the signed receipt,** not from a stored snapshot. Replay protection depends on the shared control store being configured.
22. **No compliance claims.** Nothing here is certified for HIPAA, GDPR, DPDP or medical-device regulation.

## Report and language

23. **Hindi PDF uses fpdf2 with uharfbuzz shaping.** Matras and conjuncts render correctly on a checked page. The Hindi text layer is not reliable for copy-paste or text extraction (poppler and pypdf both split or garble some words). Treat Hindi PDFs as visual output only until this is fixed.
24. **Hindi legend, labels and knowledge-base text have not been reviewed by a fluent Hindi reviewer.** No reviewer is available for this prototype. Hindi PDF output is an unreviewed draft, expected to be used rarely, and English is the primary report. The blueprint release checklist item stays open until a reviewer signs off.
25. **Warnings and system messages inside the Hindi PDF are in English** by design.

## Chatbot

26. **Chatbot answers depend on the selected provider.** If the provider is unavailable, the offline FAQ answers and does not invent results.
27. **Free-tier provider rate limits** can cause slow or failed answers. The backend returns a safe fallback.
28. **Knowledge base sections have IDs and feed the provider prompt, but are not cited in responses yet.** The API returns no section IDs, and the offline FAQ is still keyword-based (blueprint 4.10). Hindi section text is a draft pending fluent-reviewer sign-off.

## Reports and receipts

29. **The classification PDF has no Grad-CAM image.** For a classification finding the signed receipt binds the mask hash but not Grad-CAM, so Grad-CAM is left out of the report.
30. **Each analysis receipt is single-use once a PDF is delivered, and expires** after `ANALYSIS_RECEIPT_TTL_SECONDS` (default 300 s, maximum 900 s). A failed report build releases the receipt for retry; a reservation lasts 60 s. The local guard is process-only; set `REQUIRE_DISTRIBUTED_CONTROLS=true` with Upstash for shared replay protection. Clients must run a new analysis for each report, including for the second language.
31. **A report needs the analysis mask.** The report request must send `segmentation_png_base64` from the analysis result. Clients that omit it receive HTTP 422.
32. **Performance is measured on one CPU-only WSL machine** (8 images, 3 runs). Warm analyze p50 is about 4.6 s and the worker uses about 2 GB RSS. These figures are not a deployment target. GPU and other hosts are not measured.


## Post-merge status (23 December 2026)

PR #26 (`feature/backend-v32-integration`) is merged into `main` (`37aa086`). The following are still open:

- Backend deployment and production database migration (migration 0007) are not run.
- Private storage configuration (`NEUROINSIGHT_PRIVATE`) and live cleanup verification after 24 hours are not run.
- Hindi PDF keeps its Draft label until a fluent reviewer approves it. No reviewer has been found yet.
- Live chatbot check (demo case 18) needs a provider key. Offline FAQ is tested.
- Labelled-image check on 20 images (23 Dec): 15/20 correct, with the five known misses 00004, 00229, 00276, 00280 and 00394. Predicted class and confidence match the integration CSV on all 20. This is a small mapping check, not a clinical accuracy result.
- Demo checklist cases 9, 10 and 11 need a manual run on the WSL worker.
