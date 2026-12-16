import pytest

from neuroinsight_api.fusion_rules import (
    FINAL_POSSIBLE_TUMOR,
    LOW_CONFIDENCE_THRESHOLD,
    MASK_UNCERTAINTY_THRESHOLD,
    RULES_VERSION,
    fuse,
)

# Golden table from the ML owner (Model Facts v2). Columns:
# image, predicted class, confidence, mask pixels, expected review, expected mask_uncertain, expected final label
# mask_uncertainty is set to 0.0 (below threshold) except where the table says mask_uncertain is True.
GOLDEN = [
    ("00001_gl", "glioma", 0.9981, 5585, False, False, "glioma"),
    ("00004_gl", "pituitary", 0.7186, 2212, True, True, "pituitary"),
    ("00007_gl", "glioma", 0.9973, 0, True, False, "glioma"),
    ("00257_me", "meningioma", 0.9936, 15400, False, False, "meningioma"),
    ("00276_me", "no_tumor", 0.9486, 0, False, False, "no_tumor"),
    ("00280_me", "no_tumor", 0.5647, 0, True, False, "no_tumor"),
    ("00561_no", "no_tumor", 0.9962, 0, False, False, "no_tumor"),
    ("00701_pi", "pituitary", 0.9980, 1489, False, False, "pituitary"),
]


@pytest.mark.parametrize("name,cls,conf,px,review,unc,label", GOLDEN)
def test_golden_fixture_flags_match_the_ml_owner_table(name, cls, conf, px, review, unc, label):
    uncertainty = 0.30 if unc else 0.05
    decision = fuse(cls, conf, px, uncertainty)
    assert decision.needs_review is review, name
    assert decision.mask_uncertain is unc, name
    assert decision.final_label == label, name
    assert decision.rules_version == RULES_VERSION


def test_low_confidence_alone_triggers_review_with_a_traceable_rule():
    decision = fuse("no_tumor", 0.50, 0, 0.0)
    assert decision.needs_review is True
    assert "R1_LOW_CONFIDENCE" in decision.triggered_rules
    assert decision.review_reasons[0].startswith("low classifier confidence:")


def test_confidence_exactly_at_threshold_is_not_flagged():
    assert fuse("no_tumor", LOW_CONFIDENCE_THRESHOLD, 0, 0.0).needs_review is False


def test_mask_found_for_no_tumor_becomes_possible_tumor_and_is_reviewed():
    decision = fuse("no_tumor", 0.99, 120, 0.0)
    assert decision.final_label == FINAL_POSSIBLE_TUMOR
    assert decision.tumor_detected is True
    assert decision.needs_review is True
    assert "R2_NO_TUMOR_BUT_MASK" in decision.triggered_rules


def test_tumor_class_with_empty_mask_is_reviewed_but_keeps_the_class():
    decision = fuse("meningioma", 0.99, 0, 0.0)
    assert decision.final_label == "meningioma"
    assert decision.tumor_detected is True
    assert decision.needs_review is True
    assert "R3_TUMOR_BUT_NO_MASK" in decision.triggered_rules


def test_uncertainty_at_threshold_does_not_set_mask_uncertain():
    assert fuse("glioma", 0.99, 500, MASK_UNCERTAINTY_THRESHOLD).mask_uncertain is False


def test_mask_uncertainty_does_not_change_the_diagnosis_level_flag():
    decision = fuse("glioma", 0.99, 500, 0.9)
    assert decision.mask_uncertain is True
    assert decision.needs_review is False


def test_missing_segmentation_is_never_a_negative_result():
    decision = fuse("no_tumor", 0.99, None, None)
    assert decision.status == "partial"
    assert decision.needs_review is True
    assert decision.tumor_detected is None
    assert decision.final_label == "no_tumor"
    assert "R0_SEGMENTATION_MISSING" in decision.triggered_rules


def test_missing_segmentation_for_a_tumor_class_keeps_the_class_and_flags_review():
    decision = fuse("glioma", 0.99, None, None)
    assert decision.status == "partial"
    assert decision.tumor_detected is True
    assert decision.needs_review is True


def test_unknown_uncertainty_with_a_mask_is_noted_not_guessed():
    decision = fuse("glioma", 0.99, 500, None)
    assert decision.mask_uncertain is False
    assert decision.mask_notes == ["mask uncertainty could not be computed"]


@pytest.mark.parametrize("bad_class", ["Glioma", "notumor", "unknown"])
def test_only_the_four_locked_class_names_are_accepted(bad_class):
    with pytest.raises(ValueError):
        fuse(bad_class, 0.99, 0, 0.0)


def test_confidence_and_pixel_inputs_are_validated():
    with pytest.raises(ValueError):
        fuse("glioma", 1.5, 0, 0.0)
    with pytest.raises(ValueError):
        fuse("glioma", 0.9, -1, 0.0)
