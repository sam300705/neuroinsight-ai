"""Fail-closed, short-lived integrity receipts for server-issued Mode A reports.

Receipts are HMAC-authenticated and single-use only within the current process.
They are intentionally not described as distributed replay protection or non-repudiation.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import threading
import time
import uuid
from dataclasses import dataclass
from typing import Any

from .schemas import AnalysisMode, AnalysisResponse
from .v32_runtime import MODEL_VERSION


RECEIPT_VERSION = "v1"
DEFAULT_RECEIPT_TTL_SECONDS = 300
MAX_RECEIPT_TTL_SECONDS = 900
MIN_RECEIPT_SECRET_BYTES = 32
MAX_CONSUMED_RECEIPTS = 2_048
# A report reservation lasts longer than the 30 s report timeout, then expires so a crashed build can be retried.
RESERVATION_LEASE_SECONDS = 60


class AnalysisReceiptError(ValueError):
    """Raised for a public-safe analysis receipt verification failure."""

    def __init__(self, category: str):
        super().__init__(category)
        self.category = category


@dataclass(frozen=True)
class VerifiedAnalysisReceipt:
    analysis: AnalysisResponse
    grad_cam_sha256: str | None
    expires_at: int
    receipt_id: str


class ReceiptReplayGuard:
    """Bounded, process-local single-use guard; not a distributed replay defense.

    A receipt is first reserved while a report is being built (lease-limited), then
    committed once the PDF is ready to deliver. A failed build releases the reservation,
    so the same receipt can be retried. Only a committed receipt is refused permanently.
    """

    def __init__(self, max_entries: int = MAX_CONSUMED_RECEIPTS):
        self.max_entries = max_entries
        self._consumed: dict[str, int] = {}
        self._reserved: dict[str, tuple[int, int, str]] = {}  # lease expiry, receipt expiry, owner
        self._lock = threading.Lock()

    def _purge(self, now: int) -> None:
        self._consumed = {key: expiry for key, expiry in self._consumed.items() if expiry > now}
        self._reserved = {key: value for key, value in self._reserved.items() if value[0] > now and value[1] > now}

    def reserve(self, receipt_id: str, expires_at: int, now: int, lease_seconds: int = RESERVATION_LEASE_SECONDS, *, owner: str = "") -> None:
        with self._lock:
            self._purge(now)
            if receipt_id in self._consumed:
                raise AnalysisReceiptError("replayed")
            if receipt_id in self._reserved:
                raise AnalysisReceiptError("in_progress")
            if len(self._consumed) + len(self._reserved) >= self.max_entries:
                raise AnalysisReceiptError("replay_guard_full")
            lease = min(max(1, int(lease_seconds)), max(1, expires_at - now))
            self._reserved[receipt_id] = (now + lease, expires_at, owner)

    def commit(self, receipt_id: str, expires_at: int, now: int, *, owner: str = "") -> None:
        with self._lock:
            self._purge(now)
            if receipt_id not in self._reserved or self._reserved[receipt_id][2] != owner:
                raise AnalysisReceiptError("reservation_lost")
            del self._reserved[receipt_id]
            self._consumed[receipt_id] = expires_at

    def release(self, receipt_id: str, *, owner: str = "") -> None:
        with self._lock:
            if receipt_id in self._reserved and self._reserved[receipt_id][2] == owner:
                del self._reserved[receipt_id]

    def consume_once(self, receipt_id: str, expires_at: int, now: int) -> None:
        self.reserve(receipt_id, expires_at, now)
        self.commit(receipt_id, expires_at, now)


receipt_replay_guard = ReceiptReplayGuard()


def _b64url_encode(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).decode("ascii").rstrip("=")


def _b64url_decode(value: str) -> bytes:
    if not value or not all(char.isalnum() or char in "-_" for char in value):
        raise AnalysisReceiptError("invalid")
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def _configured_secret() -> bytes | None:
    value = os.getenv("ANALYSIS_RECEIPT_SECRET", "")
    secret = value.encode("utf-8")
    return secret if len(secret) >= MIN_RECEIPT_SECRET_BYTES else None


def _configured_ttl_seconds() -> int:
    try:
        configured = int(os.getenv("ANALYSIS_RECEIPT_TTL_SECONDS", str(DEFAULT_RECEIPT_TTL_SECONDS)))
    except ValueError:
        return DEFAULT_RECEIPT_TTL_SECONDS
    return min(MAX_RECEIPT_TTL_SECONDS, max(1, configured))


def _reportable_analysis(analysis: AnalysisResponse) -> dict[str, Any]:
    if analysis.mode is not AnalysisMode.CLASSIFICATION:
        raise AnalysisReceiptError("mode")
    legacy_model = analysis.model_version == "bdneuro-v7-resnet50-head-only-exp005"
    v32_model = analysis.model_version == MODEL_VERSION
    if not (legacy_model or v32_model) or v32_model != (analysis.finding is not None):
        raise AnalysisReceiptError("model")
    if analysis.status not in {"complete", "low_confidence"} or not analysis.predicted_class:
        raise AnalysisReceiptError("analysis")
    excluded = {"analysis_receipt": True, "grad_cam_png_base64": True}
    excluded["finding"] = {"mask_png_base64", "overlay_png_base64"} if v32_model else True
    return analysis.model_dump(mode="json", exclude=excluded)


def issue_analysis_receipt(analysis: AnalysisResponse, *, now: int | None = None, secret: bytes | None = None) -> str | None:
    """Return a signed receipt or None when no acceptable signing secret is configured."""
    signing_secret = secret if secret is not None else _configured_secret()
    if signing_secret is None or len(signing_secret) < MIN_RECEIPT_SECRET_BYTES:
        return None
    issued_at = int(time.time()) if now is None else now
    expires_at = issued_at + _configured_ttl_seconds()
    grad_cam = analysis.grad_cam_png_base64 if analysis.finding is None else None
    mask = analysis.finding.mask_png_base64 if analysis.finding else None
    try:
        grad_cam_sha256 = hashlib.sha256(base64.b64decode(grad_cam, validate=True)).hexdigest() if grad_cam else None
        mask_sha256 = hashlib.sha256(base64.b64decode(mask, validate=True)).hexdigest() if mask else None
    except Exception as exc:
        raise AnalysisReceiptError("analysis") from exc
    claims = {
        "v": RECEIPT_VERSION,
        "iat": issued_at,
        "exp": expires_at,
        "jti": str(uuid.uuid4()),
        "analysis": _reportable_analysis(analysis),
        "grad_cam_sha256": grad_cam_sha256,
    }
    if analysis.finding is not None:
        claims["mask_sha256"] = mask_sha256
    encoded_claims = _b64url_encode(json.dumps(claims, sort_keys=True, separators=(",", ":")).encode("utf-8"))
    signature = _b64url_encode(hmac.new(signing_secret, encoded_claims.encode("ascii"), hashlib.sha256).digest())
    return f"{RECEIPT_VERSION}.{encoded_claims}.{signature}"


def verify_analysis_receipt(receipt: str, grad_cam: bytes | None, *, mask: bytes | None = None, now: int | None = None, secret: bytes | None = None) -> VerifiedAnalysisReceipt:
    """Verify immutable claims and return the receipt identity without consuming it."""
    signing_secret = secret if secret is not None else _configured_secret()
    if signing_secret is None or len(signing_secret) < MIN_RECEIPT_SECRET_BYTES:
        raise AnalysisReceiptError("signing_unavailable")
    try:
        version, encoded_claims, supplied_signature = receipt.split(".")
        expected_signature = _b64url_encode(hmac.new(signing_secret, encoded_claims.encode("ascii"), hashlib.sha256).digest())
        if version != RECEIPT_VERSION or not hmac.compare_digest(supplied_signature, expected_signature):
            raise AnalysisReceiptError("invalid")
        claims = json.loads(_b64url_decode(encoded_claims).decode("utf-8"))
        if not isinstance(claims, dict) or claims.get("v") != RECEIPT_VERSION:
            raise AnalysisReceiptError("invalid")
        issued_at, expires_at, receipt_id = claims["iat"], claims["exp"], claims["jti"]
        if not isinstance(issued_at, int) or not isinstance(expires_at, int) or not isinstance(receipt_id, str) or not receipt_id:
            raise AnalysisReceiptError("invalid")
        current_time = int(time.time()) if now is None else now
        if issued_at > current_time or expires_at <= current_time or expires_at - issued_at > MAX_RECEIPT_TTL_SECONDS:
            raise AnalysisReceiptError("expired")
        analysis = AnalysisResponse.model_validate(claims["analysis"])
        _reportable_analysis(analysis)
        expected_grad_cam_hash = claims.get("grad_cam_sha256")
        actual_grad_cam_hash = hashlib.sha256(grad_cam).hexdigest() if grad_cam is not None else None
        expected_mask_hash = claims.get("mask_sha256")
        actual_mask_hash = hashlib.sha256(mask).hexdigest() if mask is not None else None
        if expected_grad_cam_hash != actual_grad_cam_hash or expected_mask_hash != actual_mask_hash:
            raise AnalysisReceiptError("invalid")
    except AnalysisReceiptError:
        raise
    except (KeyError, TypeError, ValueError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise AnalysisReceiptError("invalid") from exc
    return VerifiedAnalysisReceipt(analysis=analysis, grad_cam_sha256=expected_grad_cam_hash, expires_at=expires_at, receipt_id=receipt_id)


def consume_analysis_receipt(receipt: str, grad_cam: bytes | None, *, now: int | None = None, secret: bytes | None = None, replay_guard: ReceiptReplayGuard | None = None) -> VerifiedAnalysisReceipt:
    """Verify a report receipt and consume it with the process-local guard."""
    verified = verify_analysis_receipt(receipt, grad_cam, now=now, secret=secret)
    current_time = int(time.time()) if now is None else now
    (replay_guard or receipt_replay_guard).consume_once(verified.receipt_id, verified.expires_at, current_time)
    return verified
