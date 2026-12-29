# Known limitations - NeuroInsight AI backend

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
12. **The API upload limit is 50 MiB** (D21). Effective limits also depend on the frontend and proxy.

## Platform and runtime

13. **v3.2 inference needs Linux (Unix domain sockets).** On Windows the worker returns 503. Local demos on Windows show "no model result" by design.
14. **Real v3.2 inference is verified on one Linux (WSL) machine only.** The handoff hashes match `v32_artifacts.json`, the handoff's own regression check passes 8/8, and `/analyze` results match it for those 8 images. Grad-CAM and the full golden parity set (item 15) are not yet verified through the API. Other machines and the deployed environment still need the same checks.
15. **Ten golden fixtures are available.** WSL parity and fixture coverage are separate from end-to-end API validation. The reference environment label still needs confirmation (E5 below).
16. **Segmentation library version: the handoff pins `segmentation-models-pytorch==0.6.0`,** and the worker environment uses that pin. The manuscript still mentions 0.5.0. The ML owner should confirm the manuscript wording matches the version that produced the saved results.
17. **Checkpoint loading:** the notebook uses `torch.load(..., weights_only=False)`. The backend must verify SHA-256 hashes before any load, and must not load a checkpoint whose hash differs.
18. **Older `ml/classification` scripts use the label `notumor` and an older order.** They belong to the archived experiment and must not be used for the v3.2 pipeline.

## Storage, history and privacy

19. **Python returns results without storing run history.** Persistent history belongs to Node and MySQL (D11, D25). Production history remains unverified.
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
31. **Report images depend on the result.** The v3.2 client sends the analysis mask when present. A receipt bound to a mask requires the matching mask.
32. **Performance is measured on one CPU-only WSL machine** (8 images, 3 runs). Warm analyze p50 is about 4.6 s and the worker uses about 2 GB RSS. These figures are not a deployment target. GPU and other hosts are not measured.

## Post-merge status (29 December 2026)

PR #26 (`feature/backend-v32-integration`) is merged into `main` (`37aa086`). PRs #27 to #32 are also merged; `main` reached `0183b50` (PR #32). On `0183b50`, run in WSL on 29 December 2026: backend `pytest` 309 passed; `pytest ../ml/tests` 8 passed.

### Deployment evidence and remaining checks

- The frontend owner verified the Vercel production API binding and Azure v3.2 readiness. The results page does not mount `CalibrationEvidencePanel` or `ExperimentArena`. The separate `/evidence` archive contains EXP-005 data. See [production readiness](PRODUCTION_READINESS.md).
- In `client/src/lib/inferenceApi.ts`, v3.2 report requests send `analysis.finding.mask_png_base64` as `segmentation_png_base64` with the server receipt. PR #32 tests this for English and Hindi with an overlay distinct from the mask. Legacy results without a finding use the Grad-CAM path. Live PDF downloads still need confirmation.
- The running Azure API removed three backdated synthetic files across uploads, assets and reports and preserved fresh controls. This confirms scheduled cleanup with simulated age. A full 24-hour observation is pending.
- Harsh owns SQL. The production Node/MySQL target, migration history through 0006, column state and orphan counts are unverified. Confirm the target, run the [read-only checks](MIGRATIONS.md) and verify a recoverable database backup before any change. The API backup is separate.
- Hindi PDFs remain Draft pending fluent review.

### Earlier test evidence

- Live chatbot check (demo case 18) done with Groq, English and Hindi, after the completion-token fix (1200). Offline FAQ is tested separately.
- Labelled-image check on 20 images (23 Dec): 15 of 20 match the filename label, with five documented classifier errors (00004, 00229, 00276, 00280, 00394). Predicted class and confidence match the integration CSV on all 20. This is a curated prediction-consistency check, not an accuracy result.
- Demo checklist cases 9, 10 and 11 run on the WSL worker. Case 9 is the worker-down path; cases 10 and 11 are the English and Hindi PDF checks.

## Classifier and segmentation limitations (v3.2 deployment)

### Reported test-set results (with caveats)
- Classifier accuracy 0.9820 and macro-F1 0.9813 (18 errors out of 1,000 slices) on the BRISC 2025 test split. Source: classification notebook run started 2026-10-02; the integration notebook rerun reproduces it. Model: EfficientNetV2-S, folds 0-2, 4-view TTA, temperature 0.605.
- Segmentation Dice 0.8669 (reported, segmentation training notebook); integration rerun 0.8668.
- The same test set was reused during development, including the uncertainty threshold below. These are image-level results, not external, patient-independent or clinical validation.
- By plane, correct predictions: axial 390/398, coronal 300/305, sagittal 292/297. All five tumors missed after fusion are axial.

### Input plane
- The model was trained on axial, coronal and sagittal slices. The backend does not check the plane. Earlier statements that the model is "axial only" are withdrawn.
- Do not describe the input as contrast-enhanced unless the dataset documentation supports it.

### Dataset and model lines
- v3.2 is trained and tested on BRISC 2025.
- The public research API reported `neuroinsight-ai-v3.2` for 2D classification. See [Azure activation and readiness evidence](PRODUCTION_READINESS.md). Separate volumetric NIfTI segmentation remains unavailable.
- EXP-005 was a ResNet50 head-only experiment with an ONNX path. Its 889-image test split, 0.8099 accuracy and 0.55 abstention threshold belong to that historical experiment. The v3.2 pipeline uses EfficientNetV2-S at temperature 0.605, a provisional 0.90 review threshold and U-Net/ResNet34 for the predicted 2D mask.
- The [12,064-image Mendeley audit (v1)](https://doi.org/10.17632/zwr4ntf94j.1) and [BDNeuro-MRI v7](https://doi.org/10.17632/zwr4ntf94j.7) refer to different versions of one record. Image and split equivalence is unverified. Neither establishes v3.2 performance on BRISC 2025.
- SEGMENTATION_DATA_AND_EXPERIMENT.md describes a separate 128x128 CPU experiment (whole tumor, eight axial slices per case). It is not the v3.2 segmenter.

### Thresholds derived from the test split
- The mask-uncertainty threshold 0.2564 is the 90th percentile of uncertainty over the 1,000 BRISC test slices. It is used as a descriptive caution flag only (mask_uncertain). It was not tuned for accuracy, but it is test-derived. This is an exception to the no-tuning-on-test rule.
- The low-confidence threshold 0.90 was chosen from the ensemble OOF reliability table, not from the test set. It is provisional.

### Misses the system does not flag
- Three high-confidence classifier errors are not sent to review: 00229 (glioma predicted as meningioma, confidence 0.9977), 00276 (meningioma predicted as no_tumor, 0.9486), and 00394 (meningioma predicted as glioma, 0.9961). needs_review is False for all three.
- A "no tumor" answer is never a clearance. The research test set contains tumors that both modules missed, and the report states this.
- Status: 00229 and 00394 are pending ML-owner confirmation as documented errors.

### Low-confidence errors that are flagged
- 00004 (glioma predicted as pituitary, confidence 0.7186) and 00280 (meningioma predicted as no_tumor, confidence 0.5647) are flagged for review. The flag is for review only, not a correction.

### Segmentation version
- Parity check on 00004, 00229 and 00394 passes with segmentation_models_pytorch 0.6.0 (WSL, CPU-only, 29 Dec 2026). Mask is identical and class-score differences are below 1e-7. The backend pin stays 0.6.0.
- The claim that the integration run printed 0.6.0 is withdrawn. The integration run did not print a version.

### Golden fixtures (E5: all 10 outputs in, ML owner confirmation pending)
- Full outputs exist for all 10 candidate images: 00001, 00004, 00007, 00229, 00257, 00276, 00280, 00394, 00561 and 00701. The seven newer sets were supplied by the ML owner on 29 December 2026. Parity on the pinned runtime (SMP 0.6.0, WSL CPU) passes for all 10 with zero mask pixel mismatches. The seven newer JSON files record SMP 0.5.0 as the environment label, and the three earlier references carry the same label. The ML owner is asked to confirm that this is a labelling difference only.

### Research prototype
- Research prototype only. Not a medical device, not clinically validated, not for clinical use.

## Dependency audit exception (pillow)

- `pip-audit --strict` ignores CVE-2026-137940 (pillow 13.0.0, `ImageMath` integer divide/modulo overflow). No fixed release exists on PyPI as of 2026-12-26. The application does not call `ImageMath`.
- Review date: 2027-01-31. Remove the `--ignore-vuln` flag in `.github/workflows/verify.yml` once a fixed pillow is pinned.
