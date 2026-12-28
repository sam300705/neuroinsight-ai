# Production readiness • 28 December 2026 UTC

**Release blocked.** This check covers [main at 1c3a2e0](https://github.com/sam300705/neuroinsight-ai/commit/1c3a2e06b3f012677f59c0da28e081f477f90198) and the additional local regression tests in this change. No production settings, schemas or data changed.

## Verified remotely

- Main contains #26, #30, #31, #28, #29 and #27. [Main verification](https://github.com/sam300705/neuroinsight-ai/actions/runs/52256601627) succeeded. Of 15 existing open PRs, eight showed successful Vercel statuses and seven lacked that status. No separate pending Vercel approval was identified. Missing statuses do not establish approval.
- [Production deployment](https://vercel.com/sam300705s-projects/neuroinsight-ai/6ezJHZattZ7o2WJiED6yd4p3HE3a) was READY. Vercel fetched [primary](https://neuroinsight.us.ci) and [fallback](https://neuroinsight-ai-inky.vercel.app) over HTTPS with status 200 and the same index-C6-v5MMs.js entry as the deployment.
- **API configuration missing.** Vercel listed VITE_INFERENCE_API_BASE_URL on three preview branches only. In the [deployed module](https://neuroinsight.us.ci/assets/inferenceApi-CL06OEgq.js), analysis, PDF and chat immediately return configuration errors without sending requests. On the primary domain, GET /health, /api/v1/model-info and /api/trpc/auth.me each returned HTML with HTTP 200. These responses confirm the SPA fallback and cannot verify API health or authentication.

## Local evidence

- 309 Python tests passed with one Starlette TestClient deprecation warning. 305 Vitest tests passed across 55 files, including two new synthetic English and Hindi request checks. Each passes the parsed mask and server receipt to the report endpoint while excluding the overlay and Grad-CAM. Legacy Grad-CAM coverage remains.
- TypeScript, Vite build and Drizzle metadata check passed. No MySQL connection was made. pnpm 10.4.1 production audit reported no known vulnerabilities. Strict pip-audit reported one ignored advisory and no other known vulnerabilities. [PyPI](https://pypi.org/pypi/pillow/13.0.0/json) listed Pillow 13.0.0 as latest with no fixed release for CVE-2026-137940. Retain the scoped exception and review by 31 January 2027.
- Local coverage includes unavailable inference, report validation, chat provider and fallback behavior, ownership, scan history and cleanup. Preserve review-cfg-r1-v3.2 and temperature 0.605. Research use only. Hindi remains Draft pending fluent review.

## Production gates in execution order

1. Confirm the Azure host and Node runtime through authenticated infrastructure access. Cloud egress denied CONNECT for Azure /health, /ready and /api/v1/model-info before TLS. Availability remains unknown. No authenticated VM, database or private model handoff was available. Record deployed revisions, resource usage, service startup, reverse proxy, secret bindings, backup identifiers and rollback versions before changes.
2. Follow [0007 preflight](MIGRATIONS.md#0007--nullable-finding-metadata) against the confirmed Node database. Verify ownership, authentication and history with isolated accounts. No snapshot or migration was performed.
3. Follow [worker provisioning](V32_HANDOFF.md), verify pinned weights, socket permissions, startup, restart and failure handling. Verify private storage outside the checkout. Test synthetic expiry, fresh objects, unrelated files and symlink isolation in a dedicated environment. Verify startup and 300-second sweeps with sanitized logs. No production canary has started. Schedule a real observation at creation + 24 hours 5 minutes and record both timestamps.
4. Verify API TLS, readiness capabilities, exact production CORS origins, valid synthetic and invalid uploads, and actual inference status. Only then configure the production Vite origin and rebuild. Preserve the previous deployment and settings for rollback.
5. Shared browser initialization failed. Desktop and mobile navigation, console, requests, MRI upload, scores, review reasons, mask dimensions, outline and separate attention remain pending. Verify English and Hindi Draft PDF downloads, labels, rendering, receipt expiry/replay/retry and worker outage. Check POST /api/v1/chat in both languages for Groq source, structured output, server-side 1200-token limit, timeout, rate limiting, FAQ fallback and research disclaimers.

## Follow-up after Azure startup and production rebuild • 28 December 2026

This supersedes the missing API configuration and unknown worker status above. Full acceptance remains pending.

- Owner-provided Azure output showed both systemd units enabled, the worker ready with zero restarts and matching API and worker socket paths. The refreshed public endpoints returned ready=true and classification available for v3.2. Separate NIfTI volume segmentation remains unavailable.
- Owner-run HTTPS OPTIONS for /api/v1/analyze at 08:48 UTC returned 200 and the matching allow-origin for https://neuroinsight.us.ci. The fallback https://neuroinsight-ai-inky.vercel.app returned 400 Disallowed CORS origin. Use the primary site for acceptance. Azure settings were unchanged.
- Set only the production VITE_INFERENCE_API_BASE_URL to https://neuroinsight-v32.indiasouthcentral.cloudapp.azure.com and [rebuilt the same main commit](https://vercel.com/sam300705s-projects/neuroinsight-ai/6x6pdsWmHjt7Ba9EomTDPAFAHaWi). Vercel reported READY with both aliases. Retrieved the primary HTML and index-DLTwouum.js and verified inferenceApi-Dnw-LlcO.js contains that origin and all three analyze, report and chat paths. For frontend rollback, restore the earlier deployment linked above and remove the new production-only binding before rebuilding. Leave preview bindings intact.
- Browser startup failed and direct Azure access from the workspace remained blocked. Verify synthetic upload, actual model output, bilingual reports and chat in a browser. Backend revision, Node, database, storage, retention and other unverified gates above remain open.

## Azure activation and scheduled cleanup • 28 December 2026 UTC

Owner-provided Azure Run Command output confirms the staged FastAPI source from 1c3a2e0 passed the source digest check and connected to the existing worker. The first activation rolled back after the initial sweep failed with PermissionError. Granting the service group traversal of the root-owned parent (0710) restored access. The private directory and three namespaces remained service-owned with mode 0700. The second activation verified the new working directory and storage setting, local health and readiness, both services active and a successful startup sweep. The existing worker was preserved.

From 09:17:18 to 09:19:48 UTC the running service removed three synthetic files backdated by 25 hours, one per namespace (uploads, assets, reports). All three fresh controls survived. The log recorded retention_completed removed=3. The test script removed its controls afterward. This verifies scheduled expiry with simulated age. A full 24-hour observation requires a new canary. This check does not establish raw scan persistence or deletion of saved account artifacts.

No production Node/MySQL target has been identified. The checked VM and visible Azure resources did not show a database. Migration 0007 remains pending until the scan history service and its database are identified or provisioned.
