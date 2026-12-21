"""Demo checklist case 17: the 21st public request within one minute gets 429."""

import uuid

from fastapi.testclient import TestClient

from neuroinsight_api import app as app_module


def test_21st_public_request_in_a_minute_is_rate_limited(monkeypatch):
    identity = f"case17-{uuid.uuid4()}"
    monkeypatch.setattr(app_module, "_rate_limit_identity", lambda request: identity)
    client = TestClient(app_module.app, headers={"Origin": app_module.allowed_origins[0]})

    responses = [client.post("/api/v1/report", json={}) for _ in range(21)]

    assert all(response.status_code != 429 for response in responses[:20])
    limited = responses[20]
    assert limited.status_code == 429
    assert limited.json()["error"]["code"] == "RATE_LIMITED"
    assert limited.headers["access-control-allow-origin"] == app_module.allowed_origins[0]
    assert "Retry-After" in limited.headers["access-control-expose-headers"]
    assert int(limited.headers["Retry-After"]) >= 1
