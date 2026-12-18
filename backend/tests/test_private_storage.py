import os
import time
from pathlib import Path
from unittest import mock

import pytest

from neuroinsight_api import private_storage as ps
from neuroinsight_api.private_storage import (
    LocalPrivateStore,
    ObjectNotFound,
    StorageError,
    ensure_root_outside_repository,
    new_storage_key,
    root_from_environment,
    validate_storage_key,
)


@pytest.fixture
def store(tmp_path):
    return LocalPrivateStore(tmp_path / "private")


def test_generated_keys_are_unique_and_valid():
    keys = {new_storage_key() for _ in range(200)}
    assert len(keys) == 200
    for key in keys:
        assert validate_storage_key(key) == key


@pytest.mark.parametrize(
    "bad_key",
    ["../etc/passwd", "a/b", "..", "short", "key with spaces-and-more-than-22", "C:\\evil\\path-long-enough-key", "", None],
)
def test_path_like_or_malformed_keys_are_rejected(bad_key):
    with pytest.raises(StorageError):
        validate_storage_key(bad_key)


def test_unknown_namespace_is_rejected(store):
    with pytest.raises(StorageError):
        store.put("../secrets", new_storage_key(), b"x", "image/png")


def test_round_trip_returns_identical_bytes_and_checksum(store):
    key = new_storage_key()
    data = b"\x89PNG fake-but-stable bytes"
    stored = store.put("assets", key, data, "image/png")
    assert stored.size_bytes == len(data)
    assert len(stored.sha256) == 64
    assert store.get("assets", key) == data
    assert store.exists("assets", key) is True


def test_missing_object_raises_a_safe_not_found(store):
    with pytest.raises(ObjectNotFound):
        store.get("reports", new_storage_key())


def test_empty_payload_is_refused(store):
    with pytest.raises(StorageError):
        store.put("uploads", new_storage_key(), b"", "image/png")


def test_original_filename_never_becomes_a_path(store):
    # The API has no filename parameter at this layer. Only a random key is accepted.
    key = new_storage_key()
    store.put("uploads", key, b"data", "image/png")
    stored_paths = [p.name for p in Path(store.root).rglob("*") if p.is_file()]
    assert stored_paths == [key]


def test_failed_write_leaves_no_partial_file(store):
    key = new_storage_key()
    with mock.patch("neuroinsight_api.private_storage.os.replace", side_effect=OSError("disk full")):
        with pytest.raises(OSError):
            store.put("assets", key, b"payload", "image/png")
    assert store.exists("assets", key) is False
    leftovers = list((store.root / "assets").glob(".tmp-*"))
    assert leftovers == []


def test_delete_removes_the_object(store):
    key = new_storage_key()
    store.put("assets", key, b"x", "image/png")
    assert store.delete("assets", key) is True
    assert store.delete("assets", key) is False


def test_purge_removes_only_expired_objects(store):
    old_key, new_key = new_storage_key(), new_storage_key()
    store.put("assets", old_key, b"old", "image/png")
    store.put("assets", new_key, b"new", "image/png")
    old_path = store.root / "assets" / old_key
    past = time.time() - 7200
    os.utime(old_path, (past, past))
    removed = store.purge_expired(max_age_seconds=3600)
    assert removed == 1
    assert store.exists("assets", old_key) is False
    assert store.exists("assets", new_key) is True


def test_purge_rejects_non_positive_retention(store):
    with pytest.raises(StorageError):
        store.purge_expired(max_age_seconds=0)


def test_root_inside_the_repository_is_refused():
    inside = ps.REPO_ROOT / "private-data"
    with pytest.raises(StorageError):
        ensure_root_outside_repository(inside)


def test_repository_root_itself_is_refused():
    with pytest.raises(StorageError):
        ensure_root_outside_repository(ps.REPO_ROOT)


def test_relative_root_is_refused():
    with pytest.raises(StorageError):
        ensure_root_outside_repository(Path("relative/store"))


def test_root_from_environment_requires_the_variable():
    with pytest.raises(StorageError):
        root_from_environment({})


def test_root_from_environment_accepts_an_outside_path(tmp_path):
    assert root_from_environment({"NEUROINSIGHT_PRIVATE": str(tmp_path)}) == tmp_path.resolve()
