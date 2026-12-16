from fastapi.testclient import TestClient

from neuroinsight_api.app import app
from neuroinsight_api.errors import error_body

client = TestClient(app)


def test_error_body_has_blueprint_shape_and_legacy_detail():
    body = error_body(503, "Try later.", "req-1")
    assert body["error"] == {
        "code": "SERVICE_UNAVAILABLE",
        "message": "Try later.",
        "message_key": "error.service_unavailable",
        "request_id": "req-1",
        "retryable": True,
    }
    assert body["detail"] == "Try later."
    assert body["request_id"] == "req-1"


def test_client_errors_are_not_retryable_by_default():
    assert error_body(422, "Bad.", "r")["error"]["retryable"] is False
    assert error_body(429, "Slow down.", "r")["error"]["retryable"] is True


def test_unknown_route_uses_the_error_shape_with_request_id():
    response = client.get("/api/v1/does-not-exist", headers={"x-request-id": "not-found-test"})
    assert response.status_code == 404
    body = response.json()
    assert body["error"]["code"] == "NOT_FOUND"
    assert body["error"]["request_id"] == "not-found-test"
    assert body["error"]["retryable"] is False
    assert response.headers["x-request-id"] == "not-found-test"


def test_unsupported_endpoint_uses_the_error_shape():
    response = client.get("/api/v1/unsupported")
    assert response.status_code == 501
    assert response.json()["error"]["code"] == "NOT_IMPLEMENTED"
