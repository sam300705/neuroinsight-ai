"""Rule IDs behind the handoff pipeline's review flags (blueprint 4.5, E1)."""

from neuroinsight_api.fusion_rules import RULE_UNMAPPED, RULES_VERSION, triggered_rules_from_pipeline
from neuroinsight_api.schemas import V32Finding

# Reason text exactly as produced by the handoff pipeline's run_pipeline.
LOW_CONFIDENCE = "low classifier confidence: 0.85"
NO_TUMOR_BUT_MASK = "classifier: no_tumor, but segmentation found a tumor region"
TUMOR_BUT_NO_MASK = "classifier: glioma, but segmentation found no tumor region"


def test_low_confidence_reason_maps_to_r1():
    assert triggered_rules_from_pipeline([LOW_CONFIDENCE], False) == ["R1_LOW_CONFIDENCE"]


def test_no_tumor_with_mask_maps_to_r2():
    assert triggered_rules_from_pipeline([NO_TUMOR_BUT_MASK], False) == ["R2_NO_TUMOR_BUT_MASK"]


def test_tumor_without_mask_maps_to_r3():
    assert triggered_rules_from_pipeline([TUMOR_BUT_NO_MASK], False) == ["R3_TUMOR_BUT_NO_MASK"]


def test_uncertain_mask_adds_r4_even_without_a_review_reason():
    assert triggered_rules_from_pipeline([], True) == ["R4_MASK_UNCERTAIN"]


def test_no_reasons_and_certain_mask_trigger_no_rules():
    assert triggered_rules_from_pipeline([], False) == []


def test_unknown_reason_is_reported_not_dropped():
    assert triggered_rules_from_pipeline(["a new pipeline reason"], False) == [RULE_UNMAPPED]


def test_rules_keep_reason_order_and_do_not_repeat():
    reasons = [LOW_CONFIDENCE, TUMOR_BUT_NO_MASK, "low classifier confidence: 0.80"]
    assert triggered_rules_from_pipeline(reasons, True) == [
        "R1_LOW_CONFIDENCE",
        "R3_TUMOR_BUT_NO_MASK",
        "R4_MASK_UNCERTAIN",
    ]


def test_finding_serialises_rule_version_and_triggered_rules():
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
        "triggered_rules": triggered_rules_from_pipeline(["low classifier confidence: 0.56"], False),
    })
    dumped = finding.model_dump(by_alias=True)
    assert dumped["rule_version"] == RULES_VERSION == "r1"
    assert dumped["triggered_rules"] == ["R1_LOW_CONFIDENCE"]


def test_finding_defaults_are_safe_for_older_callers():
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
    assert finding.rule_version == RULES_VERSION
    assert finding.triggered_rules == []
