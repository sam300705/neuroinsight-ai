"""Blueprint 4.5: thresholds live in one versioned config and each run logs its version."""

import json

from neuroinsight_api import fusion_rules
from neuroinsight_api.review_config import (
    CLASSIFIER_TEMPERATURE,
    LOW_CONFIDENCE_THRESHOLD,
    MASK_UNCERTAINTY_THRESHOLD,
    REVIEW_CONFIG_VERSION,
    analysis_log_line,
)


def test_fusion_rules_use_the_versioned_thresholds():
    assert fusion_rules.LOW_CONFIDENCE_THRESHOLD == LOW_CONFIDENCE_THRESHOLD == 0.90
    assert fusion_rules.MASK_UNCERTAINTY_THRESHOLD == MASK_UNCERTAINTY_THRESHOLD == 0.2564219832420349


def test_pinned_temperature_and_version_are_the_v32_values():
    assert CLASSIFIER_TEMPERATURE == 0.605
    assert REVIEW_CONFIG_VERSION == "review-cfg-r1-v3.2"


def test_log_line_records_versions_and_no_patient_fields():
    line = analysis_log_line(
        request_id="req-1",
        model_version="neuroinsight-ai-v3.2",
        status="low_confidence",
        rule_version="r1",
    )
    record = json.loads(line)

    assert record == {
        "event": "analysis_completed",
        "model_version": "neuroinsight-ai-v3.2",
        "request_id": "req-1",
        "review_config_version": REVIEW_CONFIG_VERSION,
        "rule_version": "r1",
        "status": "low_confidence",
    }
