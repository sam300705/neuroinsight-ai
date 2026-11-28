import {
  ArrowRight,
  CheckCircle2,
  FileWarning,
  LoaderCircle,
  LockKeyhole,
  ScanSearch,
  ZoomIn,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import {
  UploadDropzone,
  type LocalFileCheck,
} from "@/components/UploadDropzone";
import {
  useAnalysis,
  type ClientAnalysisState,
} from "@/contexts/AnalysisContext";
import { copyFor } from "@/contexts/pageCopy";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  validateWithInferenceService,
  type InferenceAnalysisResponse,
} from "@/lib/inferenceApi";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { sha256File } from "@/lib/researchPassport";

const analysisStatus = {
  complete: "ready",
  low_confidence: "low_confidence",
  incompatible: "incompatible",
  unavailable: "unavailable",
  partial: "unavailable",
} as const satisfies Record<
  InferenceAnalysisResponse["status"],
  ClientAnalysisState["status"]
>;

export default function Analyse() {
  const { language } = useLanguage();
  const text = copyFor(language).analyse;
  const hindi = language === "hi";
  const [acknowledged, setAcknowledged] = useState(false);
  const [selection, setSelection] = useState<{
    file: File;
    check: LocalFileCheck;
  } | null>(null);
  const [checking, setChecking] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [serviceError, setServiceError] = useState<string | null>(null);
  const activeRequest = useRef<string | null>(null);
  const { setCurrent } = useAnalysis();
  const [, navigate] = useLocation();

  useEffect(
    () => () => {
      activeRequest.current = null;
    },
    []
  );

  async function startAnalysis() {
    if (
      !acknowledged ||
      !selection?.check.valid ||
      checking ||
      activeRequest.current
    )
      return;
    const { file, check } = selection;
    const requestId = crypto.randomUUID();
    activeRequest.current = requestId;
    setProcessing(true);
    setServiceError(null);

    try {
      const [result, inputSha256] = await Promise.all([
        validateWithInferenceService(file, "classification", requestId),
        sha256File(file),
      ]);
      if (activeRequest.current !== requestId) return;
      if (!result.ok) {
        setServiceError(result.message);
        return;
      }

      const server = result.response;
      setCurrent({
        scanId: server.scan_id,
        mode: server.mode,
        fileName: file.name,
        fileSize: file.size,
        sourceFile: file,
        inputSha256,
        previewUrl: check.previewUrl ? URL.createObjectURL(file) : undefined,
        status: analysisStatus[server.status],
        modelVersion: server.model_version,
        predictedClass: server.predicted_class,
        modelConfidenceScore: server.model_confidence_score,
        calibrated: server.calibrated,
        uncertaintyReason: server.uncertainty_reason,
        gradCamDataUrl: server.grad_cam_png_base64
          ? `data:image/png;base64,${server.grad_cam_png_base64}`
          : null,
        serverResponse: server,
        messages: [
          text.validationPassed,
          ...check.warnings,
          ...server.warnings,
          ...server.limitations,
          server.uncertainty_reason ?? "",
          server.manual_review_recommended ? text.review : "",
        ].filter(Boolean),
        createdAt: new Date().toISOString(),
      });
      navigate("/results");
    } catch {
      if (activeRequest.current === requestId) {
        setServiceError(
          hindi
            ? "विश्लेषण पूरा नहीं हुआ। फिर से प्रयास करें।"
            : "The analysis could not be completed. Try again."
        );
      }
    } finally {
      if (activeRequest.current === requestId) {
        activeRequest.current = null;
        setProcessing(false);
      }
    }
  }

  const progress = processing
    ? 2
    : checking
      ? 1
      : selection?.check.valid
        ? 2
        : 0;
  const stageLabels = hindi
    ? ["फ़ाइल चुनें", "प्रारंभिक जाँच", "सर्वर विश्लेषण", "परिणाम"]
    : ["Select image", "Local screening", "Server analysis", "Results"];

  return (
    <div className="space-y-6">
      <header className="workspace-heading workspace-enter">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {text.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--workspace-muted)]">
          {hindi
            ? "शोध के लिए एक 2D PNG या JPEG स्लाइस चुनें।"
            : "Choose one PNG or JPEG slice for research analysis."}
        </p>
      </header>

      <ol
        aria-label={hindi ? "विश्लेषण के चरण" : "Analysis stages"}
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {stageLabels.map((label, index) => (
          <li
            key={label}
            aria-current={index === progress ? "step" : undefined}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${index === progress ? "border-ring bg-accent text-accent-foreground" : "bg-card text-muted-foreground"}`}
          >
            <span className="workspace-metric text-xs" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            {label}
          </li>
        ))}
      </ol>

      <div className="workspace-enter workspace-enter-next grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section className="workspace-panel p-5">
          <h2 className="font-semibold">
            {hindi ? "डेटा उपयोग की पुष्टि" : "Confirm data use"}
          </h2>
          <ul className="mt-3 space-y-2 pl-4 text-sm text-muted-foreground [&>li]:list-disc">
            <li>
              {hindi ? "अधिकृत शोध छवियाँ" : "Authorised research images"}
            </li>
            <li>
              {hindi
                ? "रोगी या व्यक्तिगत डेटा अपलोड न करें।"
                : "Keep patient and personal data out of uploads."}
            </li>
            <li>
              {hindi
                ? "DICOM, NIfTI और टेस्ट-स्प्लिट डेटा अपलोड न करें।"
                : "Exclude DICOM, NIfTI, and test-split data."}
            </li>
          </ul>
          <label className="mt-4 flex gap-3 rounded-xl border bg-accent p-4 text-sm leading-6 text-accent-foreground">
            <input
              type="checkbox"
              checked={acknowledged}
              disabled={processing || checking}
              onChange={event => {
                setAcknowledged(event.target.checked);
                setSelection(null);
                setServiceError(null);
              }}
              className="mt-1 size-4 shrink-0 accent-[var(--workspace-accent)]"
            />
            <span>{text.dataUseLabel}</span>
          </label>
        </section>

        <section className="min-w-0 space-y-4 workspace-panel p-5">
          <h2 className="font-semibold">
            {hindi ? "शोध छवि" : "Research image"}
          </h2>
          {acknowledged ? (
            <UploadDropzone
              mode="classification"
              disabled={processing}
              onCheckingChange={value => {
                setChecking(value);
                if (value) {
                  setSelection(null);
                  setServiceError(null);
                }
              }}
              onSelect={(file, check) => setSelection({ file, check })}
            />
          ) : (
            <div className="grid min-h-36 place-content-center gap-3 rounded-2xl border border-dashed border-input bg-muted p-5 text-center text-sm text-muted-foreground">
              <LockKeyhole className="mx-auto size-5" aria-hidden="true" />
              <p>{text.unlockUpload}</p>
            </div>
          )}

          <div aria-live="polite">
            {selection && (
              <div
                className={`workspace-reveal flex items-start gap-3 rounded-2xl border p-4 ${selection.check.valid ? "border-border bg-[var(--workspace-soft)]" : "border-error-border bg-error"}`}
              >
                {selection.check.previewUrl ? (
                  <Dialog>
                    <DialogTrigger asChild>
                      <button
                        type="button"
                        className="relative size-16 shrink-0 overflow-hidden rounded-lg sm:size-20"
                        aria-label={
                          hindi
                            ? "पूर्वावलोकन बड़ा करें"
                            : "Enlarge image preview"
                        }
                      >
                        <img
                          src={selection.check.previewUrl}
                          alt={copyFor(language).results.preview}
                          className="size-full bg-slate-950 object-contain"
                        />
                        <span className="absolute right-1 bottom-1 rounded bg-slate-950/90 p-1 text-[var(--viewer-ink)]">
                          <ZoomIn className="size-3.5" aria-hidden="true" />
                        </span>
                      </button>
                    </DialogTrigger>
                    <DialogContent className="max-h-[90dvh] overflow-auto sm:max-w-2xl">
                      <DialogTitle>
                        {copyFor(language).results.preview}
                      </DialogTitle>
                      <DialogDescription className="sr-only">
                        {hindi
                          ? "चुनी गई छवि का बड़ा पूर्वावलोकन।"
                          : "Enlarged preview of the selected image."}
                      </DialogDescription>
                      <img
                        src={selection.check.previewUrl}
                        alt={copyFor(language).results.preview}
                        className="max-h-[70dvh] w-full rounded-xl bg-slate-950 object-contain"
                      />
                    </DialogContent>
                  </Dialog>
                ) : selection.check.valid ? (
                  <CheckCircle2
                    className="size-5 shrink-0 text-[var(--workspace-accent)]"
                    aria-hidden="true"
                  />
                ) : (
                  <FileWarning
                    className="size-5 shrink-0 text-error-foreground"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <h3 className="break-all font-semibold">
                    {selection.file.name}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {(selection.file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                  {selection.check.messages.length > 0 ? (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-error-foreground">
                      {selection.check.messages.map(message => (
                        <li key={message}>{message}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-[var(--workspace-accent)]">
                      {hindi ? "फ़ाइल तैयार है।" : "File ready for analysis."}
                    </p>
                  )}
                  {selection.check.warnings.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-review-foreground">
                      {selection.check.warnings.map(warning => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>

          {serviceError && (
            <div
              className="rounded-2xl border border-error-border bg-error p-4 text-error-foreground"
              role="alert"
            >
              <h3 className="font-semibold">{text.validationFailed}</h3>
              <p className="mt-1 text-sm leading-6">{serviceError}</p>
            </div>
          )}

          {processing && (
            <div className="workspace-activity" aria-hidden="true" />
          )}
          <div
            className="flex justify-end border-t border-border pt-4"
            aria-live="polite"
          >
            <button
              type="button"
              onClick={startAnalysis}
              disabled={
                !acknowledged ||
                !selection?.check.valid ||
                checking ||
                processing
              }
              className="workspace-action workspace-action-primary max-sm:w-full"
            >
              {processing ? (
                <>
                  <LoaderCircle
                    className="size-4 motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                  {text.validating}
                </>
              ) : (
                <>
                  <ScanSearch className="size-4" aria-hidden="true" />
                  {text.proceed}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
