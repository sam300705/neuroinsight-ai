"""Curated, fixed reference sections for the research assistant (blueprint 4.10).

Every section is trusted, reviewed project text. Nothing here is built from user input,
uploaded content or provider output. Retrieval only selects from this fixed list.

The Hindi wording is a draft and must be reviewed by a fluent Hindi speaker before release
(blueprint release checklist). The English wording mirrors docs/KNOWN_LIMITATIONS.md and docs/DECISIONS.md.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

Language = Literal["en", "hi"]

MAX_REFERENCE_SECTIONS = 3


@dataclass(frozen=True)
class KnowledgeSection:
    section_id: str
    en: str
    hi: str
    keywords_en: tuple[str, ...]
    keywords_hi: tuple[str, ...] = ()


SECTIONS: tuple[KnowledgeSection, ...] = (
    KnowledgeSection(
        section_id="scope.research_only",
        en="This is an experimental, non-clinical research prototype for 2D MRI analysis. It is not a medical diagnosis and does not replace a qualified radiologist.",
        hi="यह 2D MRI विश्लेषण के लिए एक प्रायोगिक, गैर-नैदानिक शोध प्रोटोटाइप है। यह चिकित्सीय निदान नहीं है और योग्य रेडियोलॉजिस्ट का स्थान नहीं लेता।",
        keywords_en=("what is", "purpose", "scope", "about", "research"),
        keywords_hi=("क्या है", "उद्देश्य"),
    ),
    KnowledgeSection(
        section_id="scope.no_treatment_advice",
        en="This assistant does not advise on treatment, medication, surgery, prognosis or follow-up. Discuss medical questions with a qualified clinician.",
        hi="यह सहायक उपचार, दवा, सर्जरी, पूर्वानुमान या फ़ॉलो-अप पर सलाह नहीं देता। चिकित्सा से जुड़े प्रश्न योग्य चिकित्सक से पूछें।",
        keywords_en=("next step", "what should", "treatment", "follow up", "follow-up"),
        keywords_hi=("अगला कदम",),
    ),
    KnowledgeSection(
        section_id="score.classifier_confidence",
        en="Classifier confidence is the model's temperature-scaled score for its own four-class decision (glioma, meningioma, pituitary, no tumor). It is not the probability of disease and not clinical certainty.",
        hi="वर्गीकारक का कॉन्फिडेंस मॉडल का तापमान-समायोजित स्कोर है, जो उसके चार-वर्ग निर्णय (ग्लायोमा, मेनिन्जियोमा, पिट्यूटरी, कोई ट्यूमर नहीं) का है। यह बीमारी की संभावना या चिकित्सीय निश्चितता नहीं है।",
        keywords_en=("confidence", "score", "probability", "certain"),
        keywords_hi=("कॉन्फिडेंस", "स्कोर", "संभावना"),
    ),
    KnowledgeSection(
        section_id="review.low_confidence_or_conflict",
        en="A low-confidence result (below 0.90) or a conflict between the classifier and the outline is flagged for qualified expert review. A flag recommends review; it is not a diagnosis.",
        hi="कम कॉन्फिडेंस (0.90 से कम) या वर्गीकारक और रूपरेखा के बीच असंगति वाले परिणाम को विशेषज्ञ समीक्षा के लिए चिह्नित किया जाता है। यह चिह्न समीक्षा की सलाह है, निदान नहीं।",
        keywords_en=("review", "uncertain", "low confidence", "warning", "conflict"),
        keywords_hi=("समीक्षा", "अनिश्चित", "चेतावनी"),
    ),
    KnowledgeSection(
        section_id="finding.possible_tumor_type_unclear",
        en="'possible tumor (type unclear)' means the classifier predicted no tumor but segmentation found a region. The tumor type is not determined, and the result needs expert review.",
        hi="'संभावित ट्यूमर (प्रकार अस्पष्ट)' का अर्थ है कि वर्गीकारक ने ट्यूमर नहीं बताया, पर सेगमेंटेशन को एक क्षेत्र मिला। ट्यूमर का प्रकार तय नहीं है और परिणाम को विशेषज्ञ समीक्षा चाहिए।",
        keywords_en=("possible tumor", "type unclear", "no tumor but", "segmentation found", "combined finding"),
        keywords_hi=("संभावित ट्यूमर", "संयुक्त निष्कर्ष"),
    ),
    KnowledgeSection(
        section_id="gradcam.qualitative_only",
        en="Grad-CAM shows regions that influenced the classifier. It is a coarse classifier-attribution map, not an exact tumor boundary and not proof of medically correct reasoning.",
        hi="Grad-CAM वे क्षेत्र दिखाता है जिन्होंने वर्गीकारक के निर्णय को प्रभावित किया। यह एक मोटा वर्गीकारक-एट्रिब्यूशन मानचित्र है, सटीक ट्यूमर सीमा नहीं, और न ही चिकित्सीय रूप से सही तर्क का प्रमाण।",
        keywords_en=("grad", "heatmap", "overlay", "attention", "highlight"),
        keywords_hi=("हीटमैप", "ओवरले"),
    ),
    KnowledgeSection(
        section_id="outline.relative_2d_area",
        en="The predicted 2D outline is reported in pixels, and as percentages of the whole image and of the estimated brain region. Physical size and volume are not reported for this 2D image.",
        hi="अनुमानित 2D रूपरेखा पिक्सेल में, और पूरी इमेज तथा अनुमानित मस्तिष्क क्षेत्र के प्रतिशत के रूप में दी जाती है। इस 2D इमेज के लिए भौतिक आकार या आयतन नहीं दिया जाता।",
        keywords_en=("outline", "area", "size", "volume", "percent", "mask", "measurement"),
        keywords_hi=("रूपरेखा", "क्षेत्रफल", "आकार", "आयतन", "प्रतिशत"),
    ),
    KnowledgeSection(
        section_id="outline.uncertain",
        en="When the outline is marked uncertain, its boundary may be incomplete or extend beyond the tumor. Treat it only as a qualitative indication.",
        hi="जब रूपरेखा को अनिश्चित चिह्नित किया गया हो, तो उसकी सीमा अधूरी या ट्यूमर से बाहर तक हो सकती है। इसे केवल गुणात्मक संकेत मानें।",
        keywords_en=("outline uncertain", "boundary", "incomplete", "uncertain outline"),
        keywords_hi=("अनिश्चित रूपरेखा", "सीमा"),
    ),
    KnowledgeSection(
        section_id="limits.brain_region_heuristic",
        en="The estimated brain region used for percentages is a heuristic 2D mask. It has not been validated as a brain segmentation, so percentages of brain area are approximate.",
        hi="प्रतिशत के लिए इस्तेमाल किया गया अनुमानित मस्तिष्क क्षेत्र एक ह्यूरिस्टिक 2D मास्क है। इसे मस्तिष्क सेगमेंटेशन के रूप में प्रमाणित नहीं किया गया है, इसलिए मस्तिष्क-क्षेत्र के प्रतिशत अनुमानित हैं।",
        keywords_en=("brain region", "brain area", "percent of brain", "heuristic"),
        keywords_hi=("मस्तिष्क क्षेत्र", "मस्तिष्क का प्रतिशत"),
    ),
    KnowledgeSection(
        section_id="limits.upload_checks",
        en="Upload checks are structural and heuristic. Passing them does not confirm that an image is a valid clinical MRI.",
        hi="अपलोड जाँचें संरचनात्मक और हिस्टिक हैं। इन्हें पास करने का अर्थ यह नहीं कि इमेज वैध क्लिनिकल MRI है।",
        keywords_en=("upload", "file", "valid mri", "plausib", "not an mri"),
        keywords_hi=("अपलोड", "फ़ाइल"),
    ),
    KnowledgeSection(
        section_id="report.limitations",
        en="Reports repeat the model version, review status and limitations shown on the result. A report does not add new findings.",
        hi="रिपोर्ट परिणाम पर दिखाए गए मॉडल संस्करण, समीक्षा स्थिति और सीमाओं को दोहराती है। रिपोर्ट कोई नया निष्कर्ष नहीं जोड़ती।",
        keywords_en=("report", "pdf", "limitation"),
        keywords_hi=("रिपोर्ट", "सीमाएँ", "सीमाएं"),
    ),
)

SECTION_IDS: tuple[str, ...] = tuple(section.section_id for section in SECTIONS)
_BY_ID: dict[str, KnowledgeSection] = {section.section_id: section for section in SECTIONS}
assert len(_BY_ID) == len(SECTIONS), "knowledge-base section IDs must be unique"


def section_text(section: KnowledgeSection, language: Language) -> str:
    return section.hi if language == "hi" else section.en


def retrieve_sections(question: str, limit: int = MAX_REFERENCE_SECTIONS) -> tuple[KnowledgeSection, ...]:
    """Pick at most `limit` fixed sections by keyword hits.

    The scope section is always first. Ties keep the curated order, so the result is deterministic.
    """
    if limit < 1:
        raise ValueError("limit must be at least 1")
    normalized = " ".join(question.casefold().split())
    scored: list[tuple[int, int, KnowledgeSection]] = []
    for index, section in enumerate(SECTIONS):
        if section.section_id == "scope.research_only":
            continue
        hits = sum(1 for term in (*section.keywords_en, *section.keywords_hi) if term in normalized)
        if hits:
            scored.append((-hits, index, section))
    scored.sort(key=lambda item: (item[0], item[1]))
    selected = [_BY_ID["scope.research_only"], *(item[2] for item in scored)]
    return tuple(selected[:limit])


def reference_block(sections: tuple[KnowledgeSection, ...], language: Language) -> str:
    """Render approved text as `[id] text` lines for the provider prompt."""
    return "\n".join(f"[{section.section_id}] {section_text(section, language)}" for section in sections)
