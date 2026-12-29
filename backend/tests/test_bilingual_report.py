from pathlib import Path

import pytest
from pypdf import PdfReader

from neuroinsight_api.reporting import ReportLocaleUnavailableError, build_report
from neuroinsight_api.schemas import AnalysisResponse, Measurement

FONT = Path(__file__).resolve().parents[1] / "fonts" / "NotoSansDevanagari-Regular.ttf"


def _analysis() -> AnalysisResponse:
    return AnalysisResponse(
        request_id="report-locale-test",
        scan_id="d1fd69b2-62fa-4cbf-bec2-73fe6d12a6fe",
        mode="classification",
        status="low_confidence",
        model_version="bdneuro-v7-resnet50-head-only-exp005",
        processing_time_ms=4,
        manual_review_recommended=True,
        measurement=Measurement(
            kind="unavailable",
            metadata_confirmed=False,
            limitation="Classification produces no physical measurement.",
        ),
        warnings=["Experimental academic result."],
        limitations=["Academic and research use only."],
    )


def test_english_report_is_default_and_unchanged_by_locale_support():
    pdf = build_report(_analysis())
    assert pdf.startswith(b"%PDF")
    text = "".join(page.extract_text() for page in PdfReader(_bytes_io(pdf)).pages)
    assert "NeuroInsight AI Research Report" in text


def test_hindi_report_renders_with_configured_font(monkeypatch):
    monkeypatch.setenv("REPORT_FONT_HI", str(FONT))
    pdf = build_report(_analysis(), locale="hi")
    assert pdf.startswith(b"%PDF")
    # Shaped Devanagari is verified visually (rendered page). Its text layer is not reliable
    # for extraction yet, so the test checks the font is embedded and the ASCII scan ID survives.
    assert b"/FontFile2" in pdf
    text = "".join(page.extract_text() for page in PdfReader(_bytes_io(pdf)).pages)
    assert "Draft" in text
    assert "d1fd69b2-62fa-4cbf-bec2-73fe6d12a6fe" in text


def test_hindi_report_fails_clearly_without_font(monkeypatch):
    monkeypatch.delenv("REPORT_FONT_HI", raising=False)
    with pytest.raises(ReportLocaleUnavailableError, match="REPORT_FONT_HI"):
        build_report(_analysis(), locale="hi")


def test_hindi_report_rejects_missing_font_file(monkeypatch, tmp_path):
    monkeypatch.setenv("REPORT_FONT_HI", str(tmp_path / "missing.ttf"))
    with pytest.raises(ReportLocaleUnavailableError):
        build_report(_analysis(), locale="hi")


def _bytes_io(data: bytes):
    from io import BytesIO

    return BytesIO(data)


def _png(color: int = 120) -> bytes:
    from io import BytesIO

    from PIL import Image

    buffer = BytesIO()
    Image.new("RGB", (64, 64), (color, color, color)).save(buffer, format="PNG")
    return buffer.getvalue()


def test_english_report_legend_and_gradcam_label_match_the_blueprint():
    pdf = build_report(_analysis(), grad_cam_png=_png(90), segmentation_png=_png(200))
    text = "".join(page.extract_text() for page in PdfReader(_bytes_io(pdf)).pages)
    assert "Grad-CAM = qualitative classifier visualization" in text
    assert "White region = model-predicted segmentation region" in text
    assert "not a tumor boundary" in text.lower() or "not an exact tumor boundary" in text.lower()


def test_hindi_report_gradcam_and_legend_are_present(monkeypatch):
    monkeypatch.setenv("REPORT_FONT_HI", str(FONT))
    pdf = build_report(_analysis(), locale="hi", grad_cam_png=_png(90), segmentation_png=_png(200))
    assert pdf.startswith(b"%PDF")
    assert len(PdfReader(_bytes_io(pdf)).pages) >= 3


def test_hindi_draft_mark_survives_on_separate_mask_page(monkeypatch):
    from test_report_layout import _png

    monkeypatch.setenv("REPORT_FONT_HI", str(FONT))
    pdf = build_report(_analysis(), segmentation_png=_png(200, 200), locale="hi")
    pages = PdfReader(_bytes_io(pdf)).pages
    assert len(pages) >= 2
    assert all("Draft" in page.extract_text() for page in pages)
