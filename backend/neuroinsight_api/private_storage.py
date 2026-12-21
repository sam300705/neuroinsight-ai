"""Private, path-safe object storage for uploads, assets and reports (blueprint sections 4.1, 4.9, 8, 9).

Rules enforced here:
- Storage keys are random and validated. Original filenames never reach a path.
- Namespaces are a fixed enum. Callers cannot choose a directory.
- Writes are atomic (temp file in the same folder, then os.replace).
- The root must come from NEUROINSIGHT_PRIVATE and must be outside the repository checkout.
- Purge removes expired objects only, based on modification time.
"""

from __future__ import annotations

import hashlib
import os
import re
import secrets
import stat
import tempfile
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

Namespace = Literal["uploads", "assets", "reports"]
ALLOWED_NAMESPACES: frozenset[str] = frozenset({"uploads", "assets", "reports"})
ASSET_TYPES: frozenset[str] = frozenset({"original", "mask", "overlay", "gradcam"})

_KEY_PATTERN = re.compile(r"^[A-Za-z0-9_-]{22,64}$")
REPO_ROOT = Path(__file__).resolve().parents[2]


class StorageError(Exception):
    """Raised for invalid keys, namespaces or unsafe configuration. Messages are safe to log."""


class ObjectNotFound(StorageError):
    pass


def new_storage_key() -> str:
    """Random, URL-safe key. 24 random bytes, about 32 characters."""
    return secrets.token_urlsafe(24)


def validate_storage_key(key: str) -> str:
    if not isinstance(key, str) or not _KEY_PATTERN.fullmatch(key):
        raise StorageError("Storage key is not a valid opaque key.")
    return key


def validate_namespace(namespace: str) -> str:
    if namespace not in ALLOWED_NAMESPACES:
        raise StorageError("Storage namespace is not allowed.")
    return namespace


@dataclass(frozen=True)
class StoredObject:
    namespace: str
    key: str
    media_type: str
    size_bytes: int
    sha256: str
    created_at: datetime


def ensure_root_outside_repository(root: Path) -> Path:
    if not root.expanduser().is_absolute():
        raise StorageError("Private storage root must be an absolute path.")
    resolved = root.expanduser().resolve()
    repo = REPO_ROOT.resolve()
    if resolved == repo or repo in resolved.parents or resolved in repo.parents or resolved == repo.parent:
        raise StorageError("Private storage root must be outside the repository checkout.")
    return resolved


def root_from_environment(environ: dict[str, str] | None = None) -> Path:
    env = os.environ if environ is None else environ
    raw = env.get("NEUROINSIGHT_PRIVATE", "").strip()
    if not raw:
        raise StorageError("NEUROINSIGHT_PRIVATE is not set; private storage is unavailable.")
    return ensure_root_outside_repository(Path(raw))


class LocalPrivateStore:
    """Local-disk implementation. The same interface can later wrap object storage."""

    def __init__(self, root: Path) -> None:
        self.root = ensure_root_outside_repository(root)
        self.root.mkdir(parents=True, exist_ok=True)
        _restrict_permissions(self.root, directory=True)

    def _path(self, namespace: str, key: str) -> Path:
        validate_namespace(namespace)
        validate_storage_key(key)
        folder = self.root / namespace
        path = (folder / key).resolve()
        if path.parent != folder.resolve():
            raise StorageError("Storage path escaped its namespace.")
        return path

    def put(self, namespace: str, key: str, data: bytes, media_type: str) -> StoredObject:
        if not data:
            raise StorageError("Refusing to store an empty object.")
        target = self._path(namespace, key)
        folder = target.parent
        folder.mkdir(parents=True, exist_ok=True)
        _restrict_permissions(folder, directory=True)
        descriptor, temp_name = tempfile.mkstemp(dir=folder, prefix=".tmp-", suffix=".part")
        try:
            with os.fdopen(descriptor, "wb") as handle:
                handle.write(data)
                handle.flush()
                os.fsync(handle.fileno())
            _restrict_permissions(Path(temp_name), directory=False)
            os.replace(temp_name, target)
        except BaseException:
            if os.path.exists(temp_name):
                os.unlink(temp_name)
            raise
        return StoredObject(
            namespace=namespace,
            key=key,
            media_type=media_type,
            size_bytes=len(data),
            sha256=hashlib.sha256(data).hexdigest(),
            created_at=datetime.now(timezone.utc),
        )

    def get(self, namespace: str, key: str) -> bytes:
        path = self._path(namespace, key)
        if not path.is_file():
            raise ObjectNotFound("Stored object was not found.")
        return path.read_bytes()

    def exists(self, namespace: str, key: str) -> bool:
        return self._path(namespace, key).is_file()

    def delete(self, namespace: str, key: str) -> bool:
        path = self._path(namespace, key)
        if path.is_file():
            path.unlink()
            return True
        return False

    def purge_expired(self, max_age_seconds: int, now: float | None = None) -> int:
        """Delete objects older than max_age_seconds. Returns the number removed."""
        return purge_directory(self.root, max_age_seconds, now)


def purge_directory(root: Path, max_age_seconds: int, now: float | None = None) -> int:
    """Sweep only files created by this store, without creating or chmodding a mount."""
    if max_age_seconds <= 0:
        raise StorageError("Retention must be a positive number of seconds.")
    root = ensure_root_outside_repository(root)
    if not root.is_dir():
        raise StorageError("Private storage directory is unavailable.")
    cutoff = (time.time() if now is None else now) - max_age_seconds
    removed = failures = 0
    for namespace in ALLOWED_NAMESPACES:
        folder = root / namespace
        try:
            if folder.is_symlink() or folder.is_junction() or not folder.is_dir():
                continue
            for entry in folder.iterdir():
                if not (_KEY_PATTERN.fullmatch(entry.name)
                        or re.fullmatch(r"\.tmp-[a-z0-9_]{8}\.part", entry.name)):
                    continue
                try:
                    info = entry.lstat()
                    if stat.S_ISREG(info.st_mode) and info.st_mtime <= cutoff:
                        entry.unlink()
                        removed += 1
                except FileNotFoundError:
                    # A writer completed its rename or another worker swept it.
                    continue
                except OSError:
                    failures += 1
        except OSError:
            failures += 1
    if failures:
        raise StorageError("Private storage cleanup incomplete.")
    return removed


def _restrict_permissions(path: Path, *, directory: bool) -> None:
    # On Windows the POSIX mode bits are ignored; the directory ACL protects the folder instead.
    try:
        os.chmod(path, 0o700 if directory else 0o600)
    except OSError:
        pass
