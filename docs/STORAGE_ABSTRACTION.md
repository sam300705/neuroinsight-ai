# Private storage and 24-hour cleanup

The demo accepts uploads up to 50 MiB. Analysis processes uploads in memory. Enabling cleanup does not enable raw scan persistence or add public file routes.

## Scope

Use a dedicated private directory outside the checkout and web root. Only the service account should have write access. Keep saved account artifacts, backups and model files on separate paths. The cleanup job never queries MySQL or calls the managed artifact provider.

LocalPrivateStore writes opaque keys directly inside `uploads/`, `assets/` and `reports/`. It writes to a temporary file and atomically renames it. Cleanup removes regular files with valid opaque keys and abandoned writer files matching the Python 3.12 naming convention (`.tmp-`, eight random characters, then `.part`). It skips links, junctions, subdirectories and unrelated names.

Expiry is inclusive at 86,400 seconds since last modification. Reading a file does not renew it. This is scheduled deletion, not an access cutoff. Files may remain until the next sweep, normally up to five minutes plus sweep time. Downtime or errors can extend that window.

## Deployment

1. Provision a dedicated, persistent directory accessible to the API process. Use mode 0700 on Linux or a restricted ACL on Windows. For Docker, mount the directory read-write and configure the absolute path **inside** the container.
2. Set `NEUROINSIGHT_PRIVATE` to that absolute directory. Leave it unset for a stateless deployment. A blank, relative, missing or repository-local directory prevents startup.
3. Start FastAPI with ASGI lifespan enabled (the default Uvicorn command). Each worker sweeps before serving and repeats five minutes after each sweep. Concurrent sweeps tolerate files already removed. Shutdown waits for an active sweep. Startup catches up after downtime.
4. Check for `retention_completed removed=N` on startup and periodically thereafter. Alert on `retention_failed` or missing runs. Check mount availability, permissions and disk health. A failed initial sweep blocks startup. Later failures retry on the next interval. Logs omit paths, keys and file contents.

## One-shot command and independent scheduling

Run from the backend directory with the backend Python environment and the same mount. The command deletes expired files immediately and exits nonzero on failure.

```sh
NEUROINSIGHT_PRIVATE=/srv/neuroinsight/private python -m neuroinsight_api.retention
```

For hosts where the API scales to zero or lifespan is disabled, schedule the command on a continuously running host with the same storage. Example service-account crontab entry (adjust paths to the installation):

```cron
*/5 * * * * cd /opt/neuroinsight/backend && NEUROINSIGHT_PRIVATE=/srv/neuroinsight/private .venv/bin/python -m neuroinsight_api.retention
```

Verify on a disposable directory with synthetic data first. Run `python -m pytest -q tests/test_private_storage.py tests/test_retention.py` from the backend directory to check expiry boundaries, isolation, startup, retries and repeat runs. Verify actual deployed logs separately before claiming operational retention.
