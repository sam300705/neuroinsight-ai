"""Versioned review thresholds for the v3.2 handoff (blueprint section 4.5).

Every value here mirrors a setting in the pinned handoff:

- LOW_CONFIDENCE_THRESHOLD: the pipeline's low_conf_thr constructor default (0.90),
  compared with the calibrated classifier confidence.
- MASK_UNCERTAINTY_THRESHOLD: unc_flag_thr in models/segmentation/uncertainty.txt. That
  file is one of the files whose digest is pinned in v32_artifacts.json, so it is verified
  when the pipeline loads.
- CLASSIFIER_TEMPERATURE: the pipeline's cls_temperature (EfficientNetV2-S, 0.605, not 0.567).

Change a value only together with a new REVIEW_CONFIG_VERSION, so that stored results can
be traced back to the thresholds that produced them.
"""

from __future__ import annotations

import json

REVIEW_CONFIG_VERSION = "review-cfg-r1-v3.2"
LOW_CONFIDENCE_THRESHOLD = 0.90
MASK_UNCERTAINTY_THRESHOLD = 0.2564219832420349
CLASSIFIER_TEMPERATURE = 0.605


def analysis_log_line(*, request_id: str, model_version: str, status: str, rule_version: str) -> str:
    """One structured log line per completed analysis. It holds no image or patient data."""
    return json.dumps(
        {
            "event": "analysis_completed",
            "model_version": model_version,
            "request_id": request_id,
            "review_config_version": REVIEW_CONFIG_VERSION,
            "rule_version": rule_version,
            "status": status,
        },
        separators=(",", ":"),
        sort_keys=True,
    )
