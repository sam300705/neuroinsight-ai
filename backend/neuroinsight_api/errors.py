"""Single error body shape for the NeuroInsight API (blueprint section 6).

Shape:
    {
      "error": {"code", "message", "message_key", "request_id", "retryable"},
      "request_id": "...",
      "detail": "..."   # legacy alias of error.message; remove after the frontend migrates
    }

Messages are safe, generic sentences. Never include stack traces, file paths,
checkpoint names, environment values or provider credentials.
"""

from __future__ import annotations

from typing import Any

DEFAULT_CODE_BY_STATUS: dict[int, str] = {
    400: "BAD_REQUEST",
    404: "NOT_FOUND",
    405: "METHOD_NOT_ALLOWED",
    409: "CONFLICT",
    413: "PAYLOAD_TOO_LARGE",
    415: "UNSUPPORTED_MEDIA_TYPE",
    422: "VALIDATION_ERROR",
    429: "RATE_LIMITED",
    500: "INTERNAL_ERROR",
    501: "NOT_IMPLEMENTED",
    503: "SERVICE_UNAVAILABLE",
}

RETRYABLE_STATUSES = frozenset({429, 503})


def error_body(
    status_code: int,
    message: str,
    request_id: str | None,
    *,
    code: str | None = None,
    retryable: bool | None = None,
) -> dict[str, Any]:
    resolved_code = code or DEFAULT_CODE_BY_STATUS.get(status_code, "ERROR")
    resolved_retryable = status_code in RETRYABLE_STATUSES if retryable is None else retryable
    return {
        "error": {
            "code": resolved_code,
            "message": message,
            "message_key": f"error.{resolved_code.lower()}",
            "request_id": request_id,
            "retryable": resolved_retryable,
        },
        "request_id": request_id,
        "detail": message,
    }
