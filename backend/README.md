# FastAPI inference service

FastAPI validates uploads and owns the public API, signed reports, and contextual research assistant. The v3.2 inference worker runs TensorFlow/Keras and PyTorch in a separate Python environment and accepts requests on a private Unix socket. Mode A supports individual JPEG and PNG MRI slices and returns an experimental combined finding and 2D outline. Volumetric Mode B remains unavailable.

See [v3.2 provisioning and startup](../docs/V32_HANDOFF.md) for the verified artifacts, CPU worker installation, service commands, and private regression workflow. FastAPI starts without the worker and reports inference unavailable until the configured worker can answer after a successful forward pass. The lightweight Vercel entry point does not contain an inference worker.

## Bilingual PDF reports (English / Hindi)

`POST /api/v1/report` accepts an optional `locale` field: `"en"` (default) or `"hi"`.

Hindi reports need a Devanagari TTF font. The repo ships Noto Sans Devanagari Regular at `backend/fonts/NotoSansDevanagari-Regular.ttf` (SIL Open Font License, see `backend/fonts/LICENSE-NotoSansDevanagari.txt`). Set the path in the backend environment:

```
REPORT_FONT_HI=fonts/NotoSansDevanagari-Regular.ttf
```

If the variable is missing or the file is not found, `locale: "hi"` returns `503` with a clear message. English reports are never affected. System warnings and limitations are still written in English inside Hindi reports; the report says so.

Note: Hindi reports are rendered with fpdf2 and HarfBuzz text shaping (`uharfbuzz`), which is needed for correct Devanagari matras and conjuncts. No fluent Hindi reviewer has checked the wording yet, so Hindi PDFs are an unreviewed draft. Do not present them as reviewed output.

## Groq research assistant provider

The research assistant can use Groq (OpenAI-compatible API) as an optional provider. The API key stays on the server and only de-identified context is sent. Enable it in the backend environment:

```
AI_PROVIDER=groq
GROQ_API_KEY=<your key>
GROQ_MODEL=openai/gpt-oss-120b
```

Never commit the key or share it in chat. If the key or model is missing, the assistant uses the deterministic offline FAQ. Provider errors, unsafe answers and malformed output also fall back to the offline FAQ, and the answer's `source` says which path was used.

## Platform notes

- The v3.2 inference worker communicates over a Unix domain socket, so real model inference runs on Linux or WSL only. On Windows the API starts, but inference endpoints return `503` (worker unavailable). This is expected.
- Local tests: `python -m pytest -q` from `backend/` (Python 3.12, see `requirements-test.lock`).

## Temporary file retention

Set `NEUROINSIGHT_PRIVATE` only for a dedicated, existing private mount. FastAPI sweeps expired files at startup and every five minutes. See [deployment and cleanup](../docs/STORAGE_ABSTRACTION.md) for the 24-hour policy, maintenance command and scheduling during downtime.
