"""Four class scores reach the finding and the PDF in the locked order (blueprint 4.8)."""

from neuroinsight_api.fusion_rules import CLASS_ORDER, class_scores_from_probs
from neuroinsight_api.schemas import V32Finding


def test_class_scores_follow_the_locked_order_and_are_rounded():
    scores = class_scores_from_probs([0.123456, 0.2, 0.3, 0.376544])
    assert list(scores) == ["glioma", "meningioma", "no_tumor", "pituitary"]
    assert scores == {"glioma": 0.1235, "meningioma": 0.2, "no_tumor": 0.3, "pituitary": 0.3765}


def test_class_order_is_the_ml_owner_label_order():
    assert CLASS_ORDER == ("glioma", "meningioma", "no_tumor", "pituitary")


def test_partial_or_missing_probabilities_give_no_scores():
    assert class_scores_from_probs(None) is None
    assert class_scores_from_probs([0.1, 0.9]) is None
    assert class_scores_from_probs([0.1, 0.2, 0.3, 0.3, 0.1]) is None


def test_finding_carries_class_scores_into_the_serialised_response():
    finding = V32Finding.model_validate({
        "class": "no_tumor",
        "confidence": 0.5646,
        "final_label": "no_tumor",
        "tumor_detected": False,
        "needs_review": True,
        "review_reasons": ["low classifier confidence: 0.56"],
        "mask_uncertain": False,
        "mask_notes": [],
        "image": {"width": 256, "height": 256},
        "bbox": None,
        "tumor_area_px": None,
        "tumor_pct_of_image": None,
        "tumor_pct_of_brain": None,
        "class_scores": class_scores_from_probs([0.1, 0.2, 0.5646, 0.1354]),
    })
    dumped = finding.model_dump(by_alias=True)
    assert dumped["class_scores"]["no_tumor"] == 0.5646
    assert list(dumped["class_scores"]) == ["glioma", "meningioma", "no_tumor", "pituitary"]


def test_finding_without_class_scores_still_validates_for_older_callers():
    finding = V32Finding.model_validate({
        "class": "glioma",
        "confidence": 0.99,
        "final_label": "glioma",
        "tumor_detected": True,
        "needs_review": False,
        "review_reasons": [],
        "mask_uncertain": False,
        "mask_notes": [],
        "image": {"width": 256, "height": 256},
        "bbox": None,
        "tumor_area_px": None,
        "tumor_pct_of_image": None,
        "tumor_pct_of_brain": None,
    })
    assert finding.class_scores is None


def _report_analysis(finding):
    from neuroinsight_api.schemas import AnalysisResponse, Measurement

    return AnalysisResponse(
        request_id="class-scores-test",
        scan_id="d1fd69b2-62fa-4cbf-bec2-73fe6d12a6fe",
        mode="classification",
        status="low_confidence",
        model_version="neuroinsight-ai-v3.2",
        processing_time_ms=4,
        predicted_class="no_tumor",
        model_confidence_score=0.5646,
        calibrated=True,
        manual_review_recommended=True,
        measurement=Measurement(
            kind="unavailable",
            metadata_confirmed=False,
            limitation="Classification produces no physical measurement.",
        ),
        finding=finding,
        warnings=["Experimental academic result."],
        limitations=["Academic and research use only."],
    )


def test_english_report_lists_the_four_class_scores(monkeypatch):
    from fpdf import FPDF

    from neuroinsight_api.reporting import build_report

    captured: list[str] = []
    original = FPDF.multi_cell

    def capture(self, *args, **kwargs):
        captured.append(str(args[-1]))
        return original(self, *args, **kwargs)

    monkeypatch.setattr(FPDF, "multi_cell", capture)
    finding = V32Finding.model_validate({
        "class": "no_tumor",
        "confidence": 0.5646,
        "final_label": "no_tumor",
        "tumor_detected": False,
        "needs_review": True,
        "review_reasons": ["low classifier confidence: 0.56"],
        "mask_uncertain": False,
        "mask_notes": [],
        "image": {"width": 256, "height": 256},
        "bbox": None,
        "tumor_area_px": None,
        "tumor_pct_of_image": None,
        "tumor_pct_of_brain": None,
        "class_scores": class_scores_from_probs([0.1, 0.2, 0.5646, 0.1354]),
    })
    pdf = build_report(_report_analysis(finding), locale="en")

    assert pdf.startswith(b"%PDF")
    assert any("Four-class scores" in text and "glioma 0.1000" in text and "No tumor detected 0.5646" in text for text in captured)


# Regression: the real worker returns class_probs as a mapping keyed by class name.
# The earlier list-only version raised ValueError on every classification analysis (HTTP 500).
WORKER_CLASS_PROBS = {"glioma": 0.001, "meningioma": 0.9977, "no_tumor": 0.0005, "pituitary": 0.0008}


def test_mapping_from_the_worker_is_named_in_the_locked_order():
    scores = class_scores_from_probs(WORKER_CLASS_PROBS)

    assert list(scores) == list(CLASS_ORDER)
    assert scores == {"glioma": 0.001, "meningioma": 0.9977, "no_tumor": 0.0005, "pituitary": 0.0008}


def test_mapping_with_missing_or_extra_classes_is_not_shown():
    assert class_scores_from_probs({"glioma": 0.5, "meningioma": 0.5}) is None
    assert class_scores_from_probs({**WORKER_CLASS_PROBS, "other": 0.1}) is None


def test_non_numeric_values_are_not_shown_instead_of_failing():
    assert class_scores_from_probs({**WORKER_CLASS_PROBS, "glioma": "glioma"}) is None
    assert class_scores_from_probs(["a", "b", "c", "d"]) is None


def test_analysis_endpoint_succeeds_with_the_worker_mapping(monkeypatch):
    import io

    from fastapi.testclient import TestClient
    from PIL import Image

    from neuroinsight_api import app as app_module

    class FakeWorker:
        def predict(self, payload):
            return {
                "bbox": None,
                "class": "meningioma",
                "class_probs": WORKER_CLASS_PROBS,
                "class_probs_uncalibrated": WORKER_CLASS_PROBS,
                "confidence": 0.9977,
                "disclaimer": "Academic and research use only.",
                "final_label": "meningioma",
                "gradcam_png_base64": None,
                "image": {"width": 256, "height": 256},
                "mask_notes": [],
                "mask_png_base64": None,
                "mask_uncertain": False,
                "model_info": {},
                "needs_review": False,
                "overlay_png_base64": None,
                "review_reasons": [],
                "seg_presence": 0.0,
                "seg_uncertainty": None,
                "timing_ms": {},
                "tumor_area_px": None,
                "tumor_detected": True,
                "tumor_pct_of_brain": None,
                "tumor_pct_of_image": None,
            }

    buffer = io.BytesIO()
    Image.effect_noise((256, 256), 64).save(buffer, format="JPEG")  # structured enough to pass upload checks
    monkeypatch.setattr(app_module.app.state, "classifier", FakeWorker(), raising=False)
    # The MRI-background check is covered elsewhere; this test targets the result mapping.
    monkeypatch.setattr(app_module, "validate_upload", lambda *args, **kwargs: None)

    response = TestClient(app_module.app).post(
        "/api/v1/analyze",
        data={"mode": "classification"},
        files={"file": ("scan.jpg", buffer.getvalue(), "image/jpeg")},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["status"] == "complete"
    assert body["finding"]["class_scores"] == {"glioma": 0.001, "meningioma": 0.9977, "no_tumor": 0.0005, "pituitary": 0.0008}
