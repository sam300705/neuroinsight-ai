"""OR fusion and review rules for the v3.2 pipeline (blueprint section 4.5).

Port of the ML owner's documented logic (Model Facts v2, 12 Dec 2026, section "OR fusion and
review rules"). Inputs are the classifier's calibrated prediction and the segmenter's mask
summary. This module never invents a value: a missing component returns a partial decision,
never a "no tumor" result.

Keep classification, segmentation and the final flag as separate fields. A tumor flag is not
a confirmed diagnosis.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from typing import Literal

from .review_config import LOW_CONFIDENCE_THRESHOLD, MASK_UNCERTAINTY_THRESHOLD

RULES_VERSION = "r1"

ClassName = Literal["glioma", "meningioma", "no_tumor", "pituitary"]
TUMOR_CLASSES = frozenset({"glioma", "meningioma", "pituitary"})

REASON_LOW_CONFIDENCE = "low classifier confidence"
REASON_NO_TUMOR_BUT_MASK = "classifier no_tumor, segmentation found a region"
REASON_TUMOR_BUT_NO_MASK = "classifier tumor class, segmentation found no region"
REASON_SEGMENTATION_MISSING = "segmentation output unavailable; no segmentation-based decision was made"

FINAL_POSSIBLE_TUMOR = "possible_tumor (type unclear)"


@dataclass(frozen=True)
class FusionDecision:
    final_label: str
    tumor_detected: bool | None
    needs_review: bool | None
    review_reasons: list[str] = field(default_factory=list)
    triggered_rules: list[str] = field(default_factory=list)
    mask_uncertain: bool | None = None
    mask_notes: list[str] = field(default_factory=list)
    rules_version: str = RULES_VERSION
    status: Literal["complete", "partial"] = "complete"


def fuse(
    predicted_class: ClassName,
    confidence: float,
    mask_pixels: int | None,
    mask_uncertainty: float | None,
) -> FusionDecision:
    """Apply the documented OR rule and review flags.

    mask_pixels is None when the segmenter did not produce a mask.
    mask_uncertainty is None when the uncertainty could not be computed.
    """
    if predicted_class not in {"glioma", "meningioma", "no_tumor", "pituitary"}:
        raise ValueError("predicted_class must be one of the four locked class names.")
    if not 0.0 <= confidence <= 1.0:
        raise ValueError("confidence must be between 0 and 1.")

    is_tumor = predicted_class in TUMOR_CLASSES
    reasons: list[str] = []
    triggers: list[str] = []

    if confidence < LOW_CONFIDENCE_THRESHOLD:
        reasons.append(f"{REASON_LOW_CONFIDENCE}: {confidence:.4f} < {LOW_CONFIDENCE_THRESHOLD:.2f}")
        triggers.append("R1_LOW_CONFIDENCE")

    if mask_pixels is None:
        # Never convert missing segmentation into a negative result.
        reasons.append(REASON_SEGMENTATION_MISSING)
        triggers.append("R0_SEGMENTATION_MISSING")
        return FusionDecision(
            final_label=predicted_class,
            tumor_detected=is_tumor if is_tumor else None,
            needs_review=True,
            review_reasons=reasons,
            triggered_rules=triggers,
            mask_uncertain=None,
            status="partial",
        )

    if mask_pixels < 0:
        raise ValueError("mask_pixels must not be negative.")

    seg_tumor = mask_pixels > 0
    mask_uncertain = False
    mask_notes: list[str] = []
    if seg_tumor and mask_uncertainty is None:
        mask_notes.append("mask uncertainty could not be computed")
    elif seg_tumor and mask_uncertainty is not None and mask_uncertainty > MASK_UNCERTAINTY_THRESHOLD:
        mask_uncertain = True  # caution on the mask only; does not change the diagnosis-level flag
        triggers.append("R4_MASK_UNCERTAIN")

    tumor_detected = is_tumor or seg_tumor
    final_label = predicted_class

    if not is_tumor and seg_tumor:
        final_label = FINAL_POSSIBLE_TUMOR
        reasons.append(REASON_NO_TUMOR_BUT_MASK)
        triggers.append("R2_NO_TUMOR_BUT_MASK")

    if is_tumor and not seg_tumor:
        reasons.append(REASON_TUMOR_BUT_NO_MASK)
        triggers.append("R3_TUMOR_BUT_NO_MASK")

    return FusionDecision(
        final_label=final_label,
        tumor_detected=tumor_detected,
        needs_review=bool(reasons),
        review_reasons=reasons,
        triggered_rules=triggers,
        mask_uncertain=mask_uncertain,
        mask_notes=mask_notes,
        status="complete",
    )


# The handoff pipeline (ML owner's run_pipeline) is the decision source at runtime. Its review
# reasons are plain text, so each known reason is mapped here to a stable rule ID. A reason that
# matches no rule is reported as RULE_UNMAPPED, never dropped, so a new pipeline reason shows up.
RULE_UNMAPPED = "R_UNMAPPED"
RULE_MASK_UNCERTAIN = "R4_MASK_UNCERTAIN"
_PIPELINE_REASON_RULES: tuple[tuple[str, str], ...] = (
    ("low classifier confidence", "R1_LOW_CONFIDENCE"),
    ("classifier: no_tumor, but segmentation found a tumor region", "R2_NO_TUMOR_BUT_MASK"),
    ("segmentation found no tumor region", "R3_TUMOR_BUT_NO_MASK"),
)


def triggered_rules_from_pipeline(review_reasons: list[str], mask_uncertain: bool) -> list[str]:
    """Return the rule IDs behind a pipeline result, in the order the reasons were produced.

    This names the branch that raised each flag. It does not decide anything: the pipeline's
    flags remain the source of truth, and this mapping is tested against its reason text.
    """
    rules: list[str] = []
    for reason in review_reasons:
        for needle, rule_id in _PIPELINE_REASON_RULES:
            if needle in reason:
                rule_id_found = rule_id
                break
        else:
            rule_id_found = RULE_UNMAPPED
        if rule_id_found not in rules:
            rules.append(rule_id_found)
    if mask_uncertain and RULE_MASK_UNCERTAIN not in rules:
        rules.append(RULE_MASK_UNCERTAIN)
    return rules


# Four-class order used by the handoff pipeline. It matches the ML owner's locked label order
# (glioma 0, meningioma 1, no_tumor 2, pituitary 3).
CLASS_ORDER: tuple[str, ...] = ("glioma", "meningioma", "no_tumor", "pituitary")
CLASS_SCORE_DECIMALS = 4


def class_scores_from_probs(probs: Mapping[str, float] | Sequence[float] | None) -> dict[str, float] | None:
    """Name the pipeline's calibrated class probabilities in the locked order.

    The pipeline returns a mapping keyed by class name (the real worker output). A plain
    sequence of four values in CLASS_ORDER is also accepted. Returns None unless all four
    classes are present and numeric, so a partial set is never shown and a malformed value
    never fails the whole analysis.
    """
    if probs is None:
        return None
    if isinstance(probs, Mapping):
        if set(probs) != set(CLASS_ORDER):
            return None
        values = [probs[name] for name in CLASS_ORDER]
    else:
        values = list(probs)
        if len(values) != len(CLASS_ORDER):
            return None
    try:
        return {name: round(float(p), CLASS_SCORE_DECIMALS) for name, p in zip(CLASS_ORDER, values)}
    except (TypeError, ValueError):
        return None
