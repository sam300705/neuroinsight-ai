# Security test map (blueprint section 11, E11)

Scope: backend (FastAPI, v3.2 worker). Each blueprint security item maps to the test that covers it. Tests run in `backend/` with `uv run --locked --extra test pytest -q`.

| Blueprint item | What is checked | Test(s) | Status |
|---|---|---|---|
| Oversized files | Declared size over the limit is rejected before multipart parsing. Malformed or oversized report requests are rejected before model parsing | `test_app.py`: `test_upload_routes_reject_bad_declared_sizes`, `test_classify_rejects_oversized_declared_requests_and_unsupported_channels`, `test_report_rejects_malformed_or_oversized_declared_requests_before_model_parsing` | Covered |
| Oversized images (decompression bomb) | Pixel budget rejects huge dimensions | `test_app.py`: `test_image_pixel_budget_rejects_decompression_bomb_sized_dimensions` | Covered |
| Spoofed MIME | Declared MIME that does not match the content is rejected | `test_app.py`: `test_upload_rejects_declared_mime_that_does_not_match_content` | Covered |
| Corrupt images | Wrong extension and corrupted content are rejected. Empty payload is rejected before decoding | `test_app.py`: `test_classify_rejects_wrong_extension_and_corrupted_image`, `test_upload_rejects_empty_payload_before_decoding` | Covered |
| Path traversal | Encoded traversal in request paths never returns a file. Symlinks inside a namespace cannot read or delete outside the root. Path-like storage keys and namespaces are rejected | `test_security_boundaries.py`: `test_encoded_traversal_in_request_paths_never_returns_a_file`, `test_symlink_inside_namespace_cannot_read_or_delete_outside_the_root`. `test_private_storage.py`: `test_path_like_or_malformed_keys_are_rejected`. `test_security_boundaries.py`: `test_every_operation_rejects_path_like_namespaces` | Covered |
| Unauthorized asset access | No asset routes are served. Mask, overlay and Grad-CAM are inline base64. Blueprint asset routes return 404, including encoded traversal attempts | `test_asset_routes_not_served.py` | Covered by absence. Re-open if asset routes are added (Q1 / S3) |
| Rate limit | Public requests return 429 with `Retry-After` and request ID. Chat has its own lower limit and returns structured 429. Fixed-window limiter and distributed limiter are tested | `test_app.py`: `test_public_demo_rate_limit_returns_retry_after_and_request_id`. `test_security_boundaries.py`: `test_chat_limit_returns_structured_429_with_retry_after`. `test_app.py`: `test_chat_has_an_independent_lower_process_local_limit`. `test_rate_limit.py`, `test_distributed_controls.py` | Covered |
| Receipt tampering | Tampered, expired, wrong-secret and Mode B receipts are rejected on report | `test_app.py`: `test_report_endpoint_rejects_tampered_expired_wrong_secret_and_mode_b_receipts`. `test_analysis_receipts.py`: `test_expired_and_wrong_secret_receipts_fail_closed` | Covered |
| CORS | Wildcard, insecure and non-origin values are rejected. Exact HTTPS and loopback origins accepted | `test_app.py`: `test_cors_configuration_rejects_wildcard_insecure_and_non_origin_values`, `test_cors_configuration_accepts_exact_https_and_loopback_origins_once` | Covered |
| Secrets scan | No secret or raw data committed. Runs in CI, not in pytest | CI workflow: repository raw-data and secret guard, tracked-file guard, `.env` block | Covered in CI |
| Missing model or worker | Missing model files fail before initialization. Missing worker socket returns `unavailable` with no silent fallback | `test_app.py`: `test_missing_worker_socket_reports_unavailable_without_fallback`. `test_v32_result.py`: `test_missing_model_files_fail_before_initialization` | Covered |

## Open items

- Blueprint "unauthorized asset access" applies once asset routes exist. Kumar's decision on Q1 (inline vs asset routes) and S3 (signed or private asset access) decides the design. Until then the test above keeps the route closed.
- Secrets scan is enforced in CI, not in pytest. Run it again after any change to `.env` handling.
- Groq key: revocation still needs Harsh to confirm (see the release checklist).
