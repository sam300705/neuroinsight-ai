"""Report wording: an empty review result reads as 'None', not 'Unavailable'."""

from fpdf import FPDF

from neuroinsight_api.reporting import build_report
from neuroinsight_api.schemas import AnalysisResponse, Measurement, V32Finding


def _analysis(*, with_finding: bool, review_reasons: list[str]) -> AnalysisResponse:
    finding = None
    if with_finding:
        finding = V32Finding.model_validate({
            "class": "meningioma",
            "confidence": 0.9936,
            "final_label": "meningioma",
            "tumor_detected": True,
            "needs_review": bool(review_reasons),
            "review_reasons": review_reasons,
            "mask_uncertain": False,
            "mask_notes": [],
            "image": {"width": 256, "height": 256},
            "bbox": None,
            "tumor_area_px": 10,
            "tumor_pct_of_image": 1.0,
            "tumor_pct_of_brain": 2.0,
        })
    return AnalysisResponse(
        request_id="wording-test",
        scan_id="d1fd69b2-62fa-4cbf-bec2-73fe6d12a6fe",
        mode="classification",
        status="complete" if with_finding else "unavailable",
        model_version="neuroinsight-ai-v3.2/000000000000" if with_finding else "unconfigured",
        processing_time_ms=4,
        predicted_class="meningioma" if with_finding else None,
        model_confidence_score=0.9936 if with_finding else None,
        calibrated=with_finding,
        uncertainty_reason=("; ".join(review_reasons) or None) if with_finding else None,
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


def _rows(monkeypatch, analysis) -> list[str]:
    captured: list[str] = []
    original = FPDF.multi_cell

    def capture(self, *args, **kwargs):
        captured.append(str(args[-1]))
        return original(self, *args, **kwargs)

    monkeypatch.setattr(FPDF, "multi_cell", capture)
    assert build_report(analysis, locale="en").startswith(b"%PDF")
    return captured


def test_finding_without_review_reasons_shows_none(monkeypatch):
    rows = _rows(monkeypatch, _analysis(with_finding=True, review_reasons=[]))

    assert any(text == "Review reasons: None" for text in rows)
    assert any(text == "Uncertainty status: None" for text in rows)
    assert not any(text.startswith("Review reasons: Unavailable") for text in rows)


def test_finding_with_review_reasons_lists_them(monkeypatch):
    rows = _rows(monkeypatch, _analysis(with_finding=True, review_reasons=["low classifier confidence: 0.56"]))

    assert any("Review reasons: low classifier confidence: 0.56" in text for text in rows)


def test_unavailable_result_keeps_unavailable_wording(monkeypatch):
    rows = _rows(monkeypatch, _analysis(with_finding=False, review_reasons=[]))

    assert any(text == "Uncertainty status: Unavailable" for text in rows)


def test_hindi_negative_prediction_preserves_uncertainty(monkeypatch):
    from test_bilingual_report import FONT

    monkeypatch.setenv("REPORT_FONT_HI", str(FONT))
    analysis = _analysis(with_finding=True, review_reasons=[])
    analysis.finding.final_label = "no_tumor"
    analysis.finding.tumor_detected = False
    analysis.predicted_class = "no_tumor"
    captured = []
    original = FPDF.multi_cell

    def capture(self, *args, **kwargs):
        captured.append(str(args[-1]))
        return original(self, *args, **kwargs)

    monkeypatch.setattr(FPDF, "multi_cell", capture)
    build_report(analysis, locale="hi")
    assert any("ट्यूमर की संभावना खारिज नहीं होती" in row for row in captured)
    assert all("उपलब्ध नहीं%" not in row for row in captured)
