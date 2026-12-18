"""Security boundary tests for private storage and HTTP routing (blueprint 4.9, Day 13–14).

Storage: every operation (put, get, exists, delete) must reject path-like keys and namespaces,
and a symlink planted inside a namespace must not let reads or deletes leave the root.
HTTP: encoded traversal in request paths must never return a file, and the chat limiter
must return a structured 429 with Retry-After.
"""

import os

import pytest
from fastapi.testclient import TestClient

from neuroinsight_api import app as app_module
from neuroinsight_api.private_storage import LocalPrivateStore, StorageError, new_storage_key
from neuroinsight_api.rate_limit import FixedWindowRateLimiter

client = TestClient(app_module.app)

BAD_KEYS = ["../etc/passwd", "..", "a/b", "..\\windows\\system32", "C:\\evil-but-long-enough-key", "short"]
BAD_NAMESPACES = ["../uploads", "uploads/../reports", "..", "/etc", "uploads/"]


@pytest.fixture
def store(tmp_path):
    return LocalPrivateStore(tmp_path / "private")


@pytest.mark.parametrize("bad_key", BAD_KEYS)
def test_get_exists_and_delete_reject_path_like_keys(store, bad_key):
    with pytest.raises(StorageError):
        store.get("uploads", bad_key)
    with pytest.raises(StorageError):
        store.exists("uploads", bad_key)
    with pytest.raises(StorageError):
        store.delete("uploads", bad_key)


@pytest.mark.parametrize("bad_namespace", BAD_NAMESPACES)
def test_every_operation_rejects_path_like_namespaces(store, bad_namespace):
    key = new_storage_key()
    with pytest.raises(StorageError):
        store.put(bad_namespace, key, b"data", "image/png")
    with pytest.raises(StorageError):
        store.get(bad_namespace, key)
    with pytest.raises(StorageError):
        store.exists(bad_namespace, key)
    with pytest.raises(StorageError):
        store.delete(bad_namespace, key)


def test_symlink_inside_namespace_cannot_read_or_delete_outside_the_root(store, tmp_path):
    outside = tmp_path / "outside-secret.txt"
    outside.write_bytes(b"do-not-read")
    key = new_storage_key()
    link = store.root / "uploads" / key
    link.parent.mkdir(parents=True, exist_ok=True)
    try:
        os.symlink(outside, link)
    except (OSError, NotImplementedError):
        pytest.skip("symlink creation needs extra privileges on this platform")
    with pytest.raises(StorageError):
        store.get("uploads", key)
    with pytest.raises(StorageError):
        store.delete("uploads", key)
    assert outside.read_bytes() == b"do-not-read"


@pytest.mark.parametrize(
    "path",
    [
        "/api/v1/reports/..%2F..%2Fetc%2Fpasswd",
        "/api/v1/uploads/..%2F..%2Fsecret",
        "/api/v1/assets/%2e%2e%2f%2e%2e%2fsecret",
        "/api/v1/../../../etc/passwd",
    ],
)
def test_encoded_traversal_in_request_paths_never_returns_a_file(path):
    response = client.get(path)
    assert response.status_code in {404, 405}
    assert "root:" not in response.text


def test_chat_limit_returns_structured_429_with_retry_after(monkeypatch):
    monkeypatch.setattr(app_module, "assistant_request_limiter", FixedWindowRateLimiter(window_seconds=60, max_requests=1))
    client.post("/api/v1/chat", json={"question": "Explain confidence"})
    blocked = client.post("/api/v1/chat", json={"question": "Explain confidence"})
    assert blocked.status_code == 429
    assert int(blocked.headers["retry-after"]) >= 1
    body = blocked.json()
    assert body["error"]["code"] == "RATE_LIMITED"
    assert body["error"]["retryable"] is True
    assert body["request_id"] == blocked.headers["x-request-id"]
