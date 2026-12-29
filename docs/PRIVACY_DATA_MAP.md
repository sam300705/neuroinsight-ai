# Privacy and Data Map

This is an engineering data inventory, not legal advice or a privacy-compliance claim.

| Data category | Purpose | Storage/retention | Deletion mechanism and boundary |
|---|---|---|---|
| Browser-selected Mode A image | Validation and experimental inference | Sent to the external inference service for processing; not retained by the dashboard by default | The dashboard does not write raw uploads to its database or managed storage. |
| Current browser analysis state | Render the current result, derived Grad-CAM, filename, and report receipt | Memory-only for the active page session; not written to local or session storage | Refresh/navigation clears the state. Startup removes the legacy `neuroinsight-current-analysis` local-storage record left by older builds, and replaced blob previews are revoked. |
| Account identity | Authenticate private history | Platform-managed user table/session; the dashboard does not persist the returned user profile in local storage | New sessions are bounded to seven days. Startup removes the legacy `manus-runtime-user-info` local-storage record from older builds; logout clears cookie and preview session fallback state. |
| Scan record | Reopen a derived research result and list history | Account-linked metadata in the application database | Per-record and delete-all operations remove ownership-scoped metadata. |
| Derived report and Grad-CAM | Optional research-history retrieval | Managed object storage only after consented save | Phase 0 uses deterministic keys and requests provider deletion before metadata deletion. A failed storage delete preserves metadata for retry; exact-head provider integration is still required before promising physical erasure publicly. |
| Diagnostics | Reliability and security debugging | Privacy-safe operational logs only | Do not record filenames, raw scan bytes, signed URLs, emails, tokens, or storage keys. |
| Optional research explanation request | Question, language and purpose. Only explicit result summaries add the [allowlisted flags, model, label and score](API_CONTRACT.md#post-apiv1chat). | FastAPI may forward the question to a configured provider. Offline FAQ is the fallback. | The client attaches no image, filename, identifier, free-text uncertainty reason, receipt or prior messages. Users must keep personal details out of their questions. |

## Consent boundary

Mode A upload now requires the user to acknowledge that the selected image is authorised, non-sensitive research material and not patient or personal medical data. This acknowledgement is a browser interaction, not proof of provenance or consent.

## Retention boundary

The current system does not claim a provider-enforced deletion period. The code now calls the managed provider's object-delete endpoint and fails retryably, but a non-production create/delete verification and retention-policy review are still required before making physical-erasure promises. See [Manual Gates](../MANUAL_GATES.md).

## Explanation-assistant logging boundary

The assistant logs only `provider`, outcome, category, latency, and the bounded request ID for operational debugging. It does **not** log the question, derived context object, provider response, filenames, account data, keys, or tokens. The process-local assistant limiter is a small burst boundary, not a distributed abuse-control guarantee.
