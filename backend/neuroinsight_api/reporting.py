from __future__ import annotations

import os
from datetime import UTC, datetime
from io import BytesIO
from pathlib import Path
from typing import Literal

from fpdf import FPDF
from fpdf.enums import XPos, YPos

from .constants import ACADEMIC_DISCLAIMER, GLIOMA_SCOPE_DISCLAIMER, GRAD_CAM_DISCLAIMER
from .schemas import AnalysisResponse
from .v32_runtime import MODEL_VERSION, pinned_identifiers

ReportLocale = Literal["en", "hi"]
HINDI_FONT_FAMILY = "NotoHi"
HINDI_FONT_ENV = "REPORT_FONT_HI"


class ReportLocaleUnavailableError(RuntimeError):
    """Raised when a requested report language cannot be rendered on this server."""


_HI_STRINGS = {
    "title": "NeuroInsight AI शोध रिपोर्ट (मसौदा / Draft)",
    "academic": "केवल शैक्षणिक और शोध उपयोग के लिए। यह प्रणाली चिकित्सीय निदान नहीं है और योग्य रेडियोलॉजिस्ट का स्थान नहीं ले सकती।",
    "generated": "समय (UTC)",
    "scan_id": "स्कैन UUID",
    "mode": "विश्लेषण मोड",
    "status": "स्थिति",
    "predicted_class": "अनुमानित वर्ग",
    "model_score": "क्लासिफ़ायर मॉडल स्कोर",
    "model_score_plain": "मॉडल स्कोर",
    "calibration": "कैलिब्रेशन स्थिति",
    "calibrated": "कैलिब्रेटेड",
    "not_calibrated": "कैलिब्रेटेड नहीं / उपलब्ध नहीं",
    "uncertainty": "अनिश्चितता की स्थिति",
    "manual_review": "मैन्युअल समीक्षा",
    "recommended": "सुझाई गई",
    "not_flagged": "चिह्नित नहीं",
    "model_version": "मॉडल संस्करण",
    "manifest_id": "मॉडल बिल्ड ID (व्युत्पन्न)",
    "preprocessing_version": "प्रीप्रोसेसिंग बिल्ड (व्युत्पन्न)",
    "class_scores": "चारों वर्गों के कैलिब्रेट किए गए स्कोर",
    "processing": "प्रोसेसिंग समय",
    "combined": "संयुक्त निष्कर्ष",
    "outline_uncertain": "2D रूपरेखा अनिश्चित",
    "review_reasons": "समीक्षा के कारण",
    "outline_pixels": "रूपरेखा क्षेत्र (पिक्सल)",
    "outline_image_pct": "रूपरेखा का प्रतिशत (पूरी इमेज)",
    "outline_brain_pct": "रूपरेखा का प्रतिशत (अनुमानित मस्तिष्क क्षेत्र)",
    "summary": "विश्लेषण सारांश",
    "measurement": "माप",
    "measurement_kind": "प्रकार",
    "measurement_value": "मान",
    "pixel_count": "पिक्सल की संख्या",
    "voxel_count": "वॉक्सल की संख्या",
    "occupancy": "क्षेत्र का प्रतिशत",
    "metadata_confirmed": "मेटाडेटा की पुष्टि",
    "limitation": "सीमा",
    "warnings": "चेतावनियाँ और तकनीकी सीमाएँ",
    "warnings_note": "(सिस्टम की चेतावनियाँ अंग्रेज़ी में दी गई हैं)",
    "gradcam": "Grad-CAM = क्लासिफ़ायर का गुणात्मक दृश्य",
    "legend_overlay": "काली पृष्ठभूमि पर सफ़ेद हिस्सा इस स्लाइस के लिए मॉडल का अनुमान है। यह 2D बाइनरी मास्क है। इससे वास्तविक आकार नहीं मापा जा सकता।",
    "gradcam_text": "Grad-CAM दिखाता है कि क्लासिफ़ायर के निर्णय में कौन से क्षेत्र प्रभावी थे। यह एक मोटा क्लासिफ़ायर-विशेषता मानचित्र है, सटीक ट्यूमर सीमा नहीं और न ही चिकित्सकीय रूप से सही तर्क का प्रमाण।",
    "outline": "अनुमानित 2D बाइनरी रूपरेखा",
    "outline_text": "प्रायोगिक 2D रूपरेखा, स्रोत इमेज के निर्देशांकों में। कोई भौतिक माप या आयतन नहीं।",
    "unavailable": "उपलब्ध नहीं",
    "yes": "हाँ",
    "no": "नहीं",
    "unknown_value": "उपलब्ध नहीं",
    "none": "कोई नहीं",
    "glioma_scope": "सेगमेंटेशन केवल अनुकूल ग्लायोमा-केंद्रित वॉल्यूमेट्रिक इनपुट तक सीमित है। मेनिंजियोमा, पिट्यूटरी ट्यूमर या स्वतंत्र 2D इमेज के लिए यह मान्य नहीं है।",
    "grad_cam_scope": "Grad-CAM",
    "class_names": {
        "glioma": "ग्लायोमा",
        "meningioma": "मेनिंजियोमा",
        "pituitary": "पिट्यूटरी",
        "no_tumor": "ट्यूमर नहीं",
        "possible_tumor (type unclear)": "संभावित ट्यूमर - प्रकार अस्पष्ट",
    },
}

_EN_STRINGS = {
    "title": "NeuroInsight AI Research Report",
    "academic": ACADEMIC_DISCLAIMER,
    "generated": "Timestamp (UTC)",
    "scan_id": "Scan UUID",
    "mode": "Analysis mode",
    "status": "Status",
    "predicted_class": "Predicted class",
    "model_score": "Classifier confidence",
    "model_score_plain": "Model confidence score",
    "calibration": "Calibration status",
    "calibrated": "Calibrated",
    "not_calibrated": "Not calibrated / unavailable",
    "uncertainty": "Uncertainty status",
    "manual_review": "Manual review",
    "recommended": "Recommended",
    "not_flagged": "Not flagged",
    "model_version": "Model version",
    "manifest_id": "Model build ID (derived from pinned source digest)",
    "preprocessing_version": "Preprocessing build (derived from pinned source digest)",
    "class_scores": "Four-class scores (calibrated)",
    "processing": "Processing time",
    "combined": "Combined finding",
    "outline_uncertain": "2D outline uncertain",
    "review_reasons": "Review reasons",
    "outline_pixels": "Outline area in pixels",
    "outline_image_pct": "Outline percentage of whole image",
    "outline_brain_pct": "Outline percentage of estimated brain region",
    "summary": "Analysis summary",
    "measurement": "Measurement",
    "measurement_kind": "Kind",
    "measurement_value": "Value",
    "pixel_count": "Pixel count",
    "voxel_count": "Voxel count",
    "occupancy": "Occupancy",
    "metadata_confirmed": "Metadata confirmed",
    "limitation": "Limitation",
    "warnings": "Warnings and technical limitations",
    "warnings_note": "",
    "gradcam": "Grad-CAM = qualitative classifier visualization",
    "legend_overlay": "White region = model-predicted segmentation region in this slice (2D binary mask on black; not a physical size).",
    "gradcam_text": GRAD_CAM_DISCLAIMER,
    "outline": "Predicted 2D binary outline",
    "outline_text": "Experimental 2D outline in source-image coordinates. No physical measurement or volume.",
    "unavailable": "Unavailable",
    "yes": "Yes",
    "no": "No",
    "unknown_value": "Unavailable",
    "none": "None",
    "glioma_scope": GLIOMA_SCOPE_DISCLAIMER,
    "grad_cam_scope": "Grad-CAM",
    "class_names": {
        "possible_tumor (type unclear)": "Possible tumor - type unclear",
        "no_tumor": "No tumor detected",
    },
}


def _strings(locale: ReportLocale) -> dict:
    return _HI_STRINGS if locale == "hi" else _EN_STRINGS


def _hindi_font_path() -> Path:
    raw = os.getenv(HINDI_FONT_ENV, "").strip()
    if not raw:
        raise ReportLocaleUnavailableError(f"{HINDI_FONT_ENV} is not set; Hindi reports are unavailable.")
    path = Path(raw)
    if not path.is_absolute():
        path = Path(__file__).resolve().parents[1] / path
    if not path.is_file() or path.suffix.lower() != ".ttf":
        raise ReportLocaleUnavailableError("The configured Hindi report font is missing or is not a TTF file.")
    return path


def _safe_text(value: object | None, unavailable: str = "Unavailable") -> str:
    return unavailable if value is None or value == "" else str(value)


class _HindiDraftPDF(FPDF):
    def footer(self) -> None:
        self.set_y(-12)
        self.set_font(HINDI_FONT_FAMILY, "", 9)
        self.cell(0, 5, f"मसौदा / Draft  ·  केवल शोध के लिए  ·  {self.page_no()}", align="C")


def _new_pdf(locale: ReportLocale) -> tuple[FPDF, str]:
    pdf = (_HindiDraftPDF if locale == "hi" else FPDF)(unit="mm", format="A4")
    pdf.set_compression(False)
    pdf.set_auto_page_break(auto=True, margin=14)
    if locale == "hi":
        font_file = str(_hindi_font_path())
        # One Devanagari face serves both regular and bold roles so fpdf2 finds each style.
        pdf.add_font(HINDI_FONT_FAMILY, "", font_file)
        pdf.add_font(HINDI_FONT_FAMILY, "B", font_file)
        # Devanagari matras and conjuncts need shaping; without it they render in the wrong places.
        pdf.set_text_shaping(use_shaping_engine=True)
        return pdf, HINDI_FONT_FAMILY
    return pdf, "Helvetica"


def build_report(
    analysis: AnalysisResponse,
    grad_cam_png: bytes | None = None,
    segmentation_png: bytes | None = None,
    locale: ReportLocale = "en",
) -> bytes:
    text = _strings(locale)
    pdf, family = _new_pdf(locale)
    pdf.add_page()
    content_width = pdf.w - pdf.l_margin - pdf.r_margin
    unavailable = text["unavailable"]
    yes_no = lambda flag: text["yes"] if flag else text["no"]  # noqa: E731

    pdf.set_font(family, "B", 18)
    pdf.cell(0, 10, text["title"], new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_x(pdf.l_margin)
    pdf.set_font(family, "B", 11)
    pdf.set_text_color(150, 45, 10)
    pdf.multi_cell(content_width, 6, text["academic"])
    pdf.set_text_color(0, 0, 0)
    pdf.ln(2)

    rows = [
        (text["scan_id"], analysis.scan_id),
        (text["generated"], datetime.now(UTC).isoformat()),
        (text["mode"], analysis.mode.value),
        (text["status"], analysis.status),
        (text["predicted_class"], analysis.predicted_class),
        (text["model_score"] if analysis.finding else text["model_score_plain"], analysis.model_confidence_score),
        (text["calibration"], text["calibrated"] if analysis.calibrated else text["not_calibrated"]),
        (text["uncertainty"], analysis.uncertainty_reason or (text["none"] if analysis.finding else text["unknown_value"])),
        (text["manual_review"], text["recommended"] if analysis.manual_review_recommended else text["not_flagged"]),
        (text["model_version"], analysis.model_version),
        (text["processing"], f"{analysis.processing_time_ms} ms"),
    ]
    if analysis.model_version == MODEL_VERSION:
        manifest_id, preprocessing_version = pinned_identifiers()
        rows.insert(-1, (text["manifest_id"], manifest_id))
        rows.insert(-1, (text["preprocessing_version"], preprocessing_version))
    if analysis.finding:
        finding = analysis.finding
        combined = text["class_names"].get(finding.final_label, finding.final_label.capitalize())
        if locale == "hi" and finding.final_label == "no_tumor":
            combined = "मॉडल को इस स्लाइस में ट्यूमर नहीं दिखा। इससे ट्यूमर की संभावना खारिज नहीं होती।"
        rows = [
            (text["combined"], combined),
            (text["outline_uncertain"], yes_no(finding.mask_uncertain)),
            (text["review_reasons"], "; ".join(finding.review_reasons) or text["none"]),
            (text["outline_pixels"], finding.tumor_area_px),
            (text["outline_image_pct"], finding.tumor_pct_of_image),
            (text["outline_brain_pct"], finding.tumor_pct_of_brain),
            (text["class_scores"], "; ".join(f"{text['class_names'].get(k, k)} {v:.4f}" for k, v in finding.class_scores.items()) if finding.class_scores else None),
        ] + rows

    pdf.set_x(pdf.l_margin)
    pdf.set_font(family, "B", 12)
    pdf.cell(0, 8, text["summary"], new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    for label, value in rows:
        pdf.set_x(pdf.l_margin)
        pdf.set_font(family, "B", 9)
        pdf.multi_cell(content_width, 5, f"{label}: {_safe_text(value, unavailable)}")

    pdf.ln(1)
    pdf.set_x(pdf.l_margin)
    pdf.set_font(family, "B", 12)
    pdf.cell(0, 8, text["measurement"], new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    measure = analysis.measurement
    occupancy = unavailable if measure.occupancy_percent is None else f"{measure.occupancy_percent}%"
    pdf.set_x(pdf.l_margin)
    pdf.set_font(family, "", 9)
    pdf.multi_cell(
        content_width,
        6,
        f"{text['measurement_kind']}: {measure.kind}. {text['measurement_value']}: {_safe_text(measure.value, unavailable)} "
        f"{_safe_text(measure.unit, '')}. {text['pixel_count']}: {_safe_text(measure.pixel_count, unavailable)}. "
        f"{text['voxel_count']}: {_safe_text(measure.voxel_count, unavailable)}. "
        f"{text['occupancy']}: {occupancy}. "
        f"{text['metadata_confirmed']}: {yes_no(measure.metadata_confirmed)}. "
        f"{text['limitation']}: {measure.limitation}",
    )
    if analysis.mode.value == "segmentation":
        pdf.set_x(pdf.l_margin)
        pdf.set_text_color(90, 50, 150)
        pdf.set_font(family, "B", 9)
        pdf.multi_cell(content_width, 6, text["glioma_scope"])
        pdf.set_text_color(0, 0, 0)

    pdf.set_x(pdf.l_margin)
    pdf.set_font(family, "B", 12)
    pdf.cell(0, 8, text["warnings"], new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font(family, "", 9)
    if text["warnings_note"]:
        pdf.set_x(pdf.l_margin)
        pdf.multi_cell(content_width, 5, text["warnings_note"])
    for warning in analysis.warnings + analysis.limitations:
        pdf.set_x(pdf.l_margin)
        pdf.multi_cell(content_width, 5, f"- {warning}")

    if grad_cam_png:
        pdf.add_page()
        pdf.set_x(pdf.l_margin)
        pdf.set_font(family, "B", 12)
        pdf.cell(0, 8, text["gradcam"], new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_x(pdf.l_margin)
        pdf.set_font(family, "", 9)
        pdf.multi_cell(content_width, 6, text["gradcam_text"])
        # In-memory image: avoids reopening a NamedTemporaryFile, which fails on Windows.
        # Explicit x: after multi_cell the cursor sits at the right margin and would push the image off the page.
        pdf.image(BytesIO(grad_cam_png), x=pdf.l_margin, w=160)
    if segmentation_png:
        pdf.add_page()
        pdf.set_x(pdf.l_margin)
        pdf.set_font(family, "B", 12)
        pdf.cell(0, 8, text["outline"], new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_x(pdf.l_margin)
        pdf.set_font(family, "", 9)
        pdf.multi_cell(content_width, 6, text["outline_text"])
        pdf.set_x(pdf.l_margin)
        pdf.multi_cell(content_width, 6, text["legend_overlay"])
        # In-memory image: avoids reopening a NamedTemporaryFile, which fails on Windows.
        pdf.image(BytesIO(segmentation_png), x=pdf.l_margin, w=160)
    return bytes(pdf.output())
