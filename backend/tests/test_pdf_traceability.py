"""Blueprint 4.8: the PDF carries the model manifest ID and preprocessing version."""

import json
from pathlib import Path

from fpdf import FPDF

from neuroinsight_api.reporting import build_report
from neuroinsight_api.schemas import AnalysisResponse, Measurement, V32Finding
from neuroinsight_api.v32_runtime import MODEL_VERSION, pinned_identifiers

ARTIFACTS = Path(__file__).parents[1] / "neuroinsight_api" / "v32_artifacts.json"


def _analysis(model_version: str = MODEL_VERSION) -> AnalysisResponse:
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
    })
    return AnalysisResponse(
        request_id="traceability-test",
        scan_id="d1fd69b2-62fa-4cbf-bec2-73fe6d12a6fe",
        mode="classification",
        status="low_confidence",
        model_version=model_version,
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


def _captured_text(monkeypatch, analysis) -> list[str]:
    captured: list[str] = []
    original = FPDF.multi_cell

    def capture(self, *args, **kwargs):
        captured.append(str(args[-1]))
        return original(self, *args, **kwargs)

    monkeypatch.setattr(FPDF, "multi_cell", capture)
    assert build_report(analysis, locale="en").startswith(b"%PDF")
    return captured


def test_pinned_identifiers_come_from_the_pinned_source_digest():
    manifest = json.loads(ARTIFACTS.read_text())
    short = manifest["source_sha256"][:12]

    manifest_id, preprocessing_version = pinned_identifiers()

    assert manifest_id == f"{MODEL_VERSION}/{short}"
    assert preprocessing_version == f"handoff-pipeline/{short}"


def test_english_report_shows_derived_build_ids_not_official_versions(monkeypatch):
    manifest_id, preprocessing_version = pinned_identifiers()
    captured = _captured_text(monkeypatch, _analysis())

    # Labels say "derived": these are build digests, not an official model version.
    assert any(f"Model build ID (derived from pinned source digest): {manifest_id}" in text for text in captured)
    assert any(f"Preprocessing build (derived from pinned source digest): {preprocessing_version}" in text for text in captured)
    assert not any("manifest ID" in text.lower() for text in captured)


def test_rows_are_left_out_for_a_different_model_version(monkeypatch):
    captured = _captured_text(monkeypatch, _analysis(model_version="bdneuro-v7-resnet50-head-only-exp005"))

    assert not any("Model build ID" in text for text in captured)
    assert not any("Preprocessing build" in text for text in captured)
