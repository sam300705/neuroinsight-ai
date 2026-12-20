"""Reserve, commit and release for report receipts.

A receipt is burned only when a PDF is delivered. A failed build (500), a missing Hindi font (503)
or a lost lease must leave the receipt usable again, while a delivered PDF stays single-use.
"""

import asyncio
import base64
import time
from io import BytesIO
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

import neuroinsight_api.analysis_receipts as receipt_module
import neuroinsight_api.app as app_module
from neuroinsight_api.analysis_receipts import AnalysisReceiptError, ReceiptReplayGuard, issue_analysis_receipt, verify_analysis_receipt
from neuroinsight_api.app import app
from neuroinsight_api.distributed_controls import (
    SharedControls,
    SharedControlUnavailable,
    SharedReplayDetected,
    SharedReplayInProgress,
)
from neuroinsight_api.rate_limit import FixedWindowRateLimiter
from neuroinsight_api.reporting import ReportLocaleUnavailableError
from neuroinsight_api.schemas import AnalysisResponse, Measurement

SECRET = b"reservation-test-secret-that-is-at-least-thirty-two-bytes"
client = TestClient(app)


@pytest.fixture(autouse=True)
def roomy_rate_limiter(monkeypatch):
    """These tests call /api/v1/report many times; keep them off the shared process-wide limiter."""
    monkeypatch.setattr(app_module, "public_request_limiter", FixedWindowRateLimiter(window_seconds=60, max_requests=1_000))


def png_bytes() -> bytes:
    buffer = BytesIO()
    Image.new("L", (64, 64), 128).save(buffer, format="PNG")
    return buffer.getvalue()


def make_receipt(monkeypatch):
    monkeypatch.setenv("ANALYSIS_RECEIPT_SECRET", SECRET.decode("ascii"))
    grad_cam = png_bytes()
    grad_cam_b64 = base64.b64encode(grad_cam).decode("ascii")
    analysis = AnalysisResponse(
        request_id="test-request",
        scan_id="d1fd69b2-62fa-4cbf-bec2-73fe6d12a6fe",
        mode="classification",
        status="complete",
        model_version="bdneuro-v7-resnet50-head-only-exp005",
        processing_time_ms=4,
        manual_review_recommended=True,
        predicted_class="glioma",
        model_confidence_score=0.7,
        calibrated=True,
        measurement=Measurement(kind="unavailable", metadata_confirmed=False, limitation="Classification produces no segmentation mask or physical measurement."),
        grad_cam_png_base64=grad_cam_b64,
        warnings=["Experimental academic result."],
        limitations=["Academic and research use only."],
    )
    receipt = issue_analysis_receipt(analysis, secret=SECRET)
    return receipt, {"analysis_receipt": receipt, "grad_cam_png_base64": grad_cam_b64}


def fresh_guard(monkeypatch) -> ReceiptReplayGuard:
    guard = ReceiptReplayGuard()
    monkeypatch.setattr(receipt_module, "receipt_replay_guard", guard)
    return guard


# ---- local guard: reserve / commit / release ----

def test_commit_makes_receipt_single_use():
    guard = ReceiptReplayGuard()
    guard.reserve("r1", expires_at=1_300, now=1_000)
    guard.commit("r1", expires_at=1_300, now=1_001)
    with pytest.raises(AnalysisReceiptError) as exc:
        guard.reserve("r1", expires_at=1_300, now=1_002)
    assert exc.value.category == "replayed"


def test_release_lets_the_same_receipt_be_reserved_again():
    guard = ReceiptReplayGuard()
    guard.reserve("r1", expires_at=1_300, now=1_000)
    guard.release("r1")
    guard.reserve("r1", expires_at=1_300, now=1_001)
    guard.commit("r1", expires_at=1_300, now=1_002)


def test_second_reserve_while_in_flight_is_refused_as_in_progress():
    guard = ReceiptReplayGuard()
    guard.reserve("r1", expires_at=1_300, now=1_000)
    with pytest.raises(AnalysisReceiptError) as exc:
        guard.reserve("r1", expires_at=1_300, now=1_010)
    assert exc.value.category == "in_progress"


def test_expired_lease_without_commit_allows_retry_but_stale_commit_is_refused():
    guard = ReceiptReplayGuard()
    guard.reserve("r1", expires_at=1_300, now=1_000, lease_seconds=60)
    with pytest.raises(AnalysisReceiptError) as stale:
        guard.commit("r1", expires_at=1_300, now=1_061)
    assert stale.value.category == "reservation_lost"

    guard.reserve("r1", expires_at=1_300, now=1_062, lease_seconds=60)
    guard.commit("r1", expires_at=1_300, now=1_063)


def test_only_one_pdf_is_committed_when_a_lease_is_taken_over():
    guard = ReceiptReplayGuard()
    guard.reserve("r1", expires_at=1_300, now=1_000, lease_seconds=60)
    guard.reserve("r1", expires_at=1_300, now=1_061, lease_seconds=60, owner="new")
    guard.release("r1")  # stale failure cannot clear the new lease
    with pytest.raises(AnalysisReceiptError):
        guard.commit("r1", expires_at=1_300, now=1_062)
    guard.commit("r1", expires_at=1_300, now=1_062, owner="new")
    with pytest.raises(AnalysisReceiptError) as second:
        guard.commit("r1", expires_at=1_300, now=1_063)
    assert second.value.category == "reservation_lost"


def test_consume_once_still_refuses_a_second_use():
    guard = ReceiptReplayGuard()
    guard.consume_once("r1", expires_at=1_300, now=1_000)
    with pytest.raises(AnalysisReceiptError) as exc:
        guard.consume_once("r1", expires_at=1_300, now=1_001)
    assert exc.value.category == "replayed"


# ---- shared controls: Lua result mapping ----

class ScriptedRedis:
    def __init__(self, results=None, error: Exception | None = None):
        self.results = list(results or [])
        self.error = error
        self.calls = []

    async def eval(self, script, keys=None, args=None):
        self.calls.append((keys, args))
        if self.error:
            raise self.error
        return self.results.pop(0)


def run(coro):
    return asyncio.run(coro)


def test_shared_reserve_accepts_ok_and_maps_states_to_errors():
    controls = SharedControls(ScriptedRedis(["OK", "reserved", "1", b"consumed"]), required=True)
    noop = lambda: None
    run(controls.reserve_receipt(owner="test", receipt_id="r", expires_at=2_000, now=1_000, lease_seconds=60, local_reserve=noop))
    with pytest.raises(SharedReplayInProgress):
        run(controls.reserve_receipt(owner="test", receipt_id="r", expires_at=2_000, now=1_000, lease_seconds=60, local_reserve=noop))
    with pytest.raises(SharedReplayDetected):
        run(controls.reserve_receipt(owner="test", receipt_id="r", expires_at=2_000, now=1_000, lease_seconds=60, local_reserve=noop))
    with pytest.raises(SharedReplayDetected):
        run(controls.reserve_receipt(owner="test", receipt_id="r", expires_at=2_000, now=1_000, lease_seconds=60, local_reserve=noop))


def test_shared_commit_requires_a_live_reservation():
    controls = SharedControls(ScriptedRedis([1, 0]), required=True)
    noop = lambda: None
    run(controls.commit_receipt(owner="test", receipt_id="r", expires_at=2_000, now=1_000, local_commit=noop))
    with pytest.raises(SharedReplayDetected):
        run(controls.commit_receipt(owner="test", receipt_id="r", expires_at=2_000, now=1_000, local_commit=noop))


def test_shared_release_is_best_effort_and_always_releases_locally():
    released = []
    controls = SharedControls(ScriptedRedis(error=OSError("network down")), required=True)
    run(controls.release_receipt(owner="test", receipt_id="r", local_release=lambda: released.append(True)))
    assert released == [True]


def test_shared_reserve_fails_closed_when_required_and_redis_is_down():
    controls = SharedControls(ScriptedRedis(error=TimeoutError()), required=True)
    with pytest.raises(SharedControlUnavailable):
        run(controls.reserve_receipt(owner="test", receipt_id="r", expires_at=2_000, now=1_000, lease_seconds=60, local_reserve=lambda: None))


# ---- endpoint: failures do not burn the receipt ----

def test_failed_pdf_build_releases_receipt_so_retry_succeeds(monkeypatch):
    fresh_guard(monkeypatch)
    receipt, payload = make_receipt(monkeypatch)
    real_build = app_module.build_report
    monkeypatch.setattr(app_module, "build_report", lambda *_args: (_ for _ in ()).throw(RuntimeError("boom")))
    assert client.post("/api/v1/report", json=payload).status_code == 500

    monkeypatch.setattr(app_module, "build_report", real_build)
    retry = client.post("/api/v1/report", json=payload)
    assert retry.status_code == 200
    assert retry.headers["content-type"] == "application/pdf"

    assert client.post("/api/v1/report", json=payload).status_code == 409


def test_hindi_unavailable_does_not_burn_receipt(monkeypatch):
    fresh_guard(monkeypatch)
    _, payload = make_receipt(monkeypatch)
    real_build = app_module.build_report

    def missing_font(*_args):
        raise ReportLocaleUnavailableError("REPORT_FONT_HI is not configured")

    monkeypatch.setattr(app_module, "build_report", missing_font)
    assert client.post("/api/v1/report", json={**payload, "locale": "hi"}).status_code == 503

    # Retry with the real Hindi renderer once the font is configured (bundled Noto Sans Devanagari).
    font = Path(__file__).resolve().parents[1] / "fonts" / "NotoSansDevanagari-Regular.ttf"
    monkeypatch.setenv("REPORT_FONT_HI", str(font))
    monkeypatch.setattr(app_module, "build_report", real_build)
    assert client.post("/api/v1/report", json={**payload, "locale": "hi"}).status_code == 200


def test_request_during_an_in_flight_report_gets_409_then_succeeds_after_release(monkeypatch):
    guard = fresh_guard(monkeypatch)
    _, payload = make_receipt(monkeypatch)
    verified = verify_analysis_receipt(payload["analysis_receipt"], base64.b64decode(payload["grad_cam_png_base64"]), now=int(time.time()))
    guard.reserve(verified.receipt_id, verified.expires_at, int(time.time()))

    busy = client.post("/api/v1/report", json=payload)
    assert busy.status_code == 409
    assert "already being generated" in busy.json()["detail"]

    guard.release(verified.receipt_id)
    assert client.post("/api/v1/report", json=payload).status_code == 200


def test_successful_report_is_still_single_use(monkeypatch):
    fresh_guard(monkeypatch)
    _, payload = make_receipt(monkeypatch)
    assert client.post("/api/v1/report", json=payload).status_code == 200
    assert client.post("/api/v1/report", json=payload).status_code == 409
