import { afterEach, describe, expect, it, vi } from "vitest";
import { askResearchExplanation, generateResearchReport, validateWithInferenceService, type InferenceAnalysisResponse } from "./inferenceApi";

const file = new File(["not-a-real-image"], "corrupted.png", { type: "image/png" });
const realResponse: InferenceAnalysisResponse = { request_id: "request-report", scan_id: "1302e92e-9b7e-43c7-825b-d767b65ea2ee", mode: "classification", status: "complete", model_version: "bdneuro-v7-resnet50-head-only-exp005", processing_time_ms: 314, manual_review_recommended: true, predicted_class: "meningioma", model_confidence_score: 0.8259, calibrated: true, grad_cam_png_base64: "real-derived-overlay", analysis_receipt: "v1.server-issued-receipt.signature", measurement: { kind: "unavailable", metadata_confirmed: false, limitation: "Classification produces no mask or physical measurement." }, warnings: ["Experimental academic result."], limitations: ["Not a medical diagnosis."] };
const safetyNotice = "Research explanation only; not medical advice or a diagnosis.";

const baseFinding = {
  schema_version: "neuroinsight-finding/v1", class: "meningioma", confidence: 0.8,
  final_label: "meningioma", tumor_detected: true, needs_review: true, review_reasons: [],
  mask_uncertain: true, mask_notes: [], image: { width: 128, height: 128 }, bbox: null,
  tumor_area_px: null, tumor_pct_of_image: null, tumor_pct_of_brain: null,
  mask_png_base64: null, overlay_png_base64: null, class_scores: null,
} satisfies NonNullable<InferenceAnalysisResponse["finding"]>;

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("validateWithInferenceService", () => {
  it.each([null, { glioma: 0.1, meningioma: 0.8, no_tumor: 0.05, pituitary: 0.05 }])(
    "accepts nullable calibrated scores in a strict finding", async class_scores => {
      vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
      const finding = { ...baseFinding, class_scores };
      const send = vi.fn().mockResolvedValue(Response.json({ ...realResponse, finding }));
      expect(await validateWithInferenceService(file, "classification", "scores", send))
        .toMatchObject({ ok: true, response: { finding } });
    },
  );

  it("shows Retry-After without resubmitting the upload", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const send = vi.fn().mockResolvedValue(new Response(null, { status: 429, headers: { "Retry-After": "23" } }));
    expect(await validateWithInferenceService(file, "classification", "limited", send))
      .toMatchObject({ ok: false, message: expect.stringContaining("retry in 23 seconds") });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("requests a new analysis after receipt replay", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const send = vi.fn().mockResolvedValue(Response.json({ detail: "This report receipt has already been used; generate a fresh analysis result." }, { status: 409 }));
    expect(await generateResearchReport(realResponse, send))
      .toMatchObject({ ok: false, message: expect.stringContaining("new analysis") });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("returns the authoritative FastAPI validation error for a corrupted upload", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example/");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ request_id: "request-1", detail: "Image payload is corrupted or cannot be decoded." }), { status: 422 }),
    );

    const result = await validateWithInferenceService(file, "classification", "request-1", fetchMock);

    expect(result).toEqual({ ok: false, message: "Image payload is corrupted or cannot be decoded." });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://inference.example/api/v1/analyze",
      expect.objectContaining({ method: "POST", headers: { "x-request-id": "request-1" } }),
    );
  });

  it("reads the blueprint error body (error.message) and keeps the legacy detail fallback", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const blueprintBody = {
      error: { code: "INVALID_UPLOAD", message: "Image payload is corrupted or cannot be decoded.", message_key: "error.invalid_upload", request_id: "request-blueprint", retryable: false },
      request_id: "request-blueprint",
      detail: "Image payload is corrupted or cannot be decoded.",
    };
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(blueprintBody), { status: 422 }));

    const result = await validateWithInferenceService(file, "classification", "request-blueprint", fetchMock);

    expect(result).toEqual({ ok: false, message: "Image payload is corrupted or cannot be decoded." });
  });

  it("preserves an honest model-unavailable server response after validation succeeds", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        request_id: "request-2", scan_id: "1302e92e-9b7e-43c7-825b-d767b65ea2ee", mode: "classification", status: "unavailable", model_version: "unconfigured", processing_time_ms: 12, manual_review_recommended: true, predicted_class: null, model_confidence_score: null, calibrated: false, uncertainty_reason: "No verified artifact is configured.", measurement: { kind: "unavailable", metadata_confirmed: false, limitation: "No model output is available." }, grad_cam_url: null, grad_cam_png_base64: null, analysis_receipt: null, segmentation_mask_url: null, warnings: ["No verified artifact is configured."], limitations: ["Academic use only."],
      }), { status: 200 }),
    );

    const result = await validateWithInferenceService(file, "classification", "request-2", fetchMock);

    expect(result).toMatchObject({ ok: true, response: { scan_id: "1302e92e-9b7e-43c7-825b-d767b65ea2ee", status: "unavailable", manual_review_recommended: true } });
  });

  it("preserves real experimental classifier output without renaming the model-confidence score as a medical probability", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        request_id: "request-4", scan_id: "86fd1bd7-b0ad-4125-9a4b-1c0d91655781", mode: "classification", status: "complete", model_version: "bdneuro-v7-resnet50-head-only-exp005", processing_time_ms: 314, manual_review_recommended: true, predicted_class: "meningioma", model_confidence_score: 0.8259, calibrated: true, grad_cam_png_base64: "real-base64-overlay", measurement: { kind: "unavailable", metadata_confirmed: false, limitation: "No mask." }, warnings: ["Experimental image-level academic result."], limitations: ["Not a medical diagnosis."],
      }), { status: 200 }),
    );

    const result = await validateWithInferenceService(file, "classification", "request-4", fetchMock);

    expect(result).toMatchObject({ ok: true, response: { status: "complete", predicted_class: "meningioma", model_confidence_score: 0.8259, calibrated: true, grad_cam_png_base64: "real-base64-overlay" } });
  });

  it("does not submit uploads when the external validation service is not configured", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "");
    const fetchMock = vi.fn();

    const result = await validateWithInferenceService(file, "classification", "request-3", fetchMock);

    expect(result.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    if (!result.ok) expect(result.message).toContain("not configured");
  });

  it("rejects a successful but contract-invalid analysis response", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      ...realResponse,
      model_confidence_score: 1.5,
    }), { status: 200 }));

    await expect(validateWithInferenceService(file, "classification", "request-invalid", fetchMock)).resolves.toEqual({
      ok: false,
      message: "The validation service returned an incomplete response. No model output is available.",
    });
  });

  it("aborts a stalled analysis request at the configured deadline", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
    }));

    const result = await validateWithInferenceService(file, "classification", "request-timeout", fetchMock as typeof fetch, 1);

    expect(result).toEqual({ ok: false, message: "The server-side validation timed out. No model output has been accepted; please retry once." });
  });

  it.each(["en", "hi"] as const)("sends the analysis mask and receipt for the %s PDF", async locale => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const finding = { ...baseFinding, mask_png_base64: "bWFzaw==", overlay_png_base64: "b3ZlcmxheQ==" };
    const send = vi.fn()
      .mockResolvedValueOnce(Response.json({ ...realResponse, finding }))
      .mockResolvedValueOnce(new Response("%PDF-1.7", { headers: { "Content-Type": "application/pdf" } }));

    const analysis = await validateWithInferenceService(file, "classification", "mask", send);
    if (!analysis.ok) throw new Error(analysis.message);
    expect((await generateResearchReport(analysis.response, send, undefined, locale)).ok).toBe(true);
    expect(send.mock.calls[1][0]).toBe("https://inference.example/api/v1/report");
    expect(JSON.parse(send.mock.calls[1][1].body)).toEqual({
      locale,
      analysis_receipt: realResponse.analysis_receipt,
      segmentation_png_base64: finding.mask_png_base64,
    });
  });

  it("generates a PDF artifact request from real response metadata and derived Grad-CAM only", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const fetchMock = vi.fn().mockResolvedValue(new Response(new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55]), { status: 200, headers: { "Content-Type": "application/pdf" } }));

    const result = await generateResearchReport(realResponse, fetchMock);

    expect(result).toEqual({ ok: true, base64: "JVBERi0xLjc=" });
    expect(fetchMock).toHaveBeenCalledWith("https://inference.example/api/v1/report", expect.objectContaining({ method: "POST", headers: { "Content-Type": "application/json" } }));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ locale: "en", analysis_receipt: "v1.server-issued-receipt.signature", grad_cam_png_base64: "real-derived-overlay" });
    expect(JSON.stringify(JSON.parse(fetchMock.mock.calls[0][1].body))).not.toMatch(/predicted_class|confidence|model_version|scan_id|warnings|limitations/i);
  });

  it.each([500, 503])("reuses the Hindi receipt once after %i", async status => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const send = vi.fn().mockResolvedValueOnce(new Response(null, { status }))
      .mockResolvedValueOnce(new Response("%PDF-1.7"));
    expect((await generateResearchReport(realResponse, send, undefined, "hi")).ok).toBe(true);
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[1][1].body).toBe(send.mock.calls[0][1].body);
    expect(JSON.parse(send.mock.calls[1][1].body)).toMatchObject({ locale: "hi", analysis_receipt: realResponse.analysis_receipt });
  });

  it("explains concurrent generation without retrying", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const send = vi.fn().mockResolvedValue(new Response(null, { status: 409 }));
    expect(await generateResearchReport(realResponse, send)).toMatchObject({ ok: false, message: expect.stringContaining("already being generated") });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("does not request, retry, or fabricate a report when the server did not issue a receipt", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const fetchMock = vi.fn();

    const result = await generateResearchReport({ ...realResponse, analysis_receipt: null }, fetchMock);

    expect(result).toEqual({ ok: false, message: "This result does not include a current server-issued report receipt, so a derived report cannot be generated." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a report whose declared size exceeds the browser safety budget", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const fetchMock = vi.fn().mockResolvedValue(new Response("%PDF", { status: 200, headers: { "Content-Length": "15000001" } }));

    await expect(generateResearchReport(realResponse, fetchMock)).resolves.toEqual({ ok: false, message: "The validation service returned an oversized report payload." });
  });

  it("sends only the explicitly allowlisted de-identified assistant fields from the browser", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      answer: "The model score is research context only.", source: "offline_faq", category: "calibration", medical_advice_refused: false, manual_review_reminder: true, disclaimer_required: true, safety_notice: safetyNotice,
    }), { status: 200 }));

    const result = await askResearchExplanation({
      question: "Explain confidence",
      language: "en",
      purpose: "result_summary",
      predicted_class: "meningioma",
      model_version: "bdneuro-v7-resnet50-head-only-exp005",
      model_confidence_score: 0.8259,
      calibrated: true,
      manual_review_recommended: true,
      grad_cam_available: true,
      measurement_available: false,
    }, fetchMock);

    expect(result).toMatchObject({ ok: true, source: "offline_faq", category: "calibration" });
    const request = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(request).toEqual({ question: "Explain confidence", language: "en", purpose: "result_summary", predicted_class: "meningioma", model_version: "bdneuro-v7-resnet50-head-only-exp005", model_confidence_score: 0.8259, calibrated: true, manual_review_recommended: true, grad_cam_available: true, measurement_available: false });
    expect(JSON.stringify(request)).not.toMatch(/file(name)?|scan_id|preview|grad_cam_png|data_url|storage|account|email|token|signed/i);
  });

  it("strips result data from questions and private fields from summaries", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const send = vi.fn().mockImplementation(async () => Response.json({}));
    const input = {
      question: "स्कोर क्या है?", language: "hi", predicted_class: "glioma",
      model_version: "neuroinsight-ai-v3.2", combined_finding: "glioma", outline_uncertain: true,
      filename: "private", scan_id: "private", mask_png_base64: "private",
      analysis_receipt: "private", uncertainty_reason: "private", email: "private",
    } as const;
    await askResearchExplanation({ ...input, purpose: "question" }, send);
    await askResearchExplanation({ ...input, purpose: "result_summary" }, send);
    expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({
      question: input.question, language: "hi", purpose: "question",
    });
    expect(JSON.parse(send.mock.calls[1][1].body)).toEqual({
      question: input.question, language: "hi", purpose: "result_summary",
      predicted_class: "glioma", model_version: "neuroinsight-ai-v3.2",
      combined_finding: "glioma", outline_uncertain: true,
    });
  });

  it("rejects an incomplete assistant response rather than displaying unvalidated provider content", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ answer: "Unvalidated" }), { status: 200 }));

    await expect(askResearchExplanation({ question: "Explain Grad-CAM", language: "en" }, fetchMock)).resolves.toEqual({ ok: false, message: "The research explanation response was incomplete." });
  });

  it("accepts a server-side Groq research answer as a valid source", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      answer: "Groq research explanation.", source: "groq", category: "general", medical_advice_refused: false, manual_review_reminder: true, disclaimer_required: true, safety_notice: safetyNotice,
    }), { status: 200 }));

    const result = await askResearchExplanation({ question: "Explain confidence", language: "en" }, fetchMock);
    expect(result).toMatchObject({ ok: true, source: "groq", answer: "Groq research explanation." });
  });

  it("rejects an assistant response with an unknown category", async () => {
    vi.stubEnv("VITE_INFERENCE_API_BASE_URL", "https://inference.example");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      answer: "Unvalidated category", source: "offline_faq", category: "diagnosis", medical_advice_refused: false, manual_review_reminder: true, disclaimer_required: true, safety_notice: safetyNotice,
    }), { status: 200 }));

    await expect(askResearchExplanation({ question: "Diagnose this", language: "en" }, fetchMock)).resolves.toEqual({ ok: false, message: "The research explanation response was incomplete." });
  });
});
