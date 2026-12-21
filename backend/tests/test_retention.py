import logging
import os
import tempfile
import time

import pytest
from fastapi.testclient import TestClient

from neuroinsight_api import retention
from neuroinsight_api.app import app
from neuroinsight_api.private_storage import StorageError, new_storage_key, purge_directory


def aged(path, timestamp):
    path.parent.mkdir(exist_ok=True)
    path.write_bytes(b"synthetic")
    os.utime(path, (timestamp, timestamp))
    return path


@pytest.mark.parametrize("namespace", ["uploads", "assets", "reports"])
def test_boundary_and_abandoned_writes(tmp_path, namespace):
    folder = tmp_path / namespace
    cutoff = 1_700_000_000
    expired = aged(folder / new_storage_key(), cutoff)
    fresh = aged(folder / new_storage_key(), cutoff + 1)
    with tempfile.NamedTemporaryFile(dir=folder, prefix=".tmp-", suffix=".part", delete=False) as f:
        abandoned = aged(folder / os.path.basename(f.name), cutoff - 1)
    active = aged(folder / ".tmp-abcdefgh.part", cutoff + 1)
    unrelated = aged(folder / "notes.txt", cutoff - 1)
    saved = aged(tmp_path / "history" / new_storage_key(), cutoff - 1)
    assert retention.RETENTION_SECONDS == 86400
    assert purge_directory(tmp_path, 86400, cutoff + 86400) == 2
    assert purge_directory(tmp_path, 86400, cutoff + 86400) == 0
    assert not expired.exists() and not abandoned.exists()
    assert all(p.exists() for p in (active, fresh, unrelated, saved))


def test_links_are_never_followed(tmp_path):
    saved = aged(tmp_path / "history" / new_storage_key(), 1)
    (tmp_path / "assets").symlink_to(saved.parent, target_is_directory=True)
    (tmp_path / "uploads").mkdir()
    link = tmp_path / "uploads" / new_storage_key()
    link.symlink_to(saved)
    assert purge_directory(tmp_path, 86400) == 0
    assert saved.exists() and link.is_symlink()


def test_api_sweeps_at_startup_and_repeats_after_failure(tmp_path, monkeypatch, caplog):
    monkeypatch.setenv("NEUROINSIGHT_PRIVATE", str(tmp_path))
    monkeypatch.setattr(retention, "INTERVAL_SECONDS", 0.02)
    old = aged(tmp_path / "reports" / new_storage_key(), 1)
    original = retention.purge_directory
    calls = []

    def flaky(root, age):
        calls.append(age)
        if len(calls) == 2:
            raise PermissionError("private filename")
        return original(root, age)

    monkeypatch.setattr(retention, "purge_directory", flaky)
    with TestClient(app):
        assert not old.exists()
        late = aged(tmp_path / "assets" / new_storage_key(), 1)
        deadline = time.monotonic() + 3
        while late.exists() and time.monotonic() < deadline:
            time.sleep(0.01)
        assert not late.exists()
    assert len(calls) >= 3 and set(calls) == {86400}
    assert "retention_failed" in caplog.text
    assert "private filename" not in caplog.text


def test_command_and_stateless_mode(tmp_path, monkeypatch, caplog):
    monkeypatch.delenv("NEUROINSIGHT_PRIVATE", raising=False)
    with TestClient(app) as client:
        assert client.get("/health").status_code == 200
    assert retention.main() == 1
    monkeypatch.setenv("NEUROINSIGHT_PRIVATE", "relative")
    assert retention.main() == 1
    monkeypatch.setenv("NEUROINSIGHT_PRIVATE", str(tmp_path / "missing"))
    with pytest.raises(StorageError), TestClient(app):
        pass
    monkeypatch.setenv("NEUROINSIGHT_PRIVATE", str(tmp_path))
    expired = aged(tmp_path / "uploads" / new_storage_key(), 1)
    with caplog.at_level(logging.INFO):
        assert retention.main() == 0
    assert not expired.exists()
    assert "removed=1" in caplog.text and expired.name not in caplog.text
