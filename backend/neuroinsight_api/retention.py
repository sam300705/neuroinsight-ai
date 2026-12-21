"""Periodic local storage cleanup and one-shot maintenance command."""

import asyncio
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from .private_storage import StorageError, purge_directory, root_from_environment

RETENTION_SECONDS = 24 * 60 * 60
INTERVAL_SECONDS = 5 * 60
logger = logging.getLogger("uvicorn.error")


def sweep(root: Path) -> bool:
    try:
        removed = purge_directory(root, RETENTION_SECONDS)
    except (OSError, StorageError) as exc:
        logger.error("retention_failed error_type=%s", type(exc).__name__)
        return False
    logger.info("retention_completed removed=%d", removed)
    return True


async def _repeat(root: Path, stop: asyncio.Event) -> None:
    while not stop.is_set():
        try:
            await asyncio.wait_for(stop.wait(), timeout=INTERVAL_SECONDS)
        except TimeoutError:
            await asyncio.to_thread(sweep, root)


@asynccontextmanager
async def scheduled_cleanup():
    if "NEUROINSIGHT_PRIVATE" not in os.environ:
        yield
        return
    root = root_from_environment()
    if not await asyncio.to_thread(sweep, root):
        raise StorageError("Initial private storage cleanup failed.")
    stop = asyncio.Event()
    task = asyncio.create_task(_repeat(root, stop))
    try:
        yield
    finally:
        stop.set()
        await task


def main() -> int:
    try:
        root = root_from_environment()
    except (OSError, StorageError):
        logger.error("retention_failed invalid_configuration")
        return 1
    return 0 if sweep(root) else 1


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    raise SystemExit(main())
