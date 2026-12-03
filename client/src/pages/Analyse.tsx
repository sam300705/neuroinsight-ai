import {
  ArrowRight,
  CheckCircle2,
  FileWarning,
  ImagePlus,
  LoaderCircle,
  LockKeyhole,
  ScanSearch,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import {
  UploadDropzone,
  type LocalFileCheck,
} from "@/components/UploadDropzone";
import { AcademicDisclaimer } from "@/components/ResearchDisclaimers";
import { PageIntro, ResearchPage } from "@/components/ResearchPage";
import { Button } from "@/components/ui/button";
import { useAnalysis } from "@/contexts/AnalysisContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { copyFor } from "@/contexts/pageCopy";
import { validateWithInferenceService } from "@/lib/inferenceApi";
import { sha256File } from "@/lib/researchPassport";

export default function Analyse() {
  const { language } = useLanguage();
  const hindi = language === "hi";
  const text = copyFor(language).analyse;
  const [acknowledged, setAcknowledged] = useState(false);
  const [selection, setSelection] = useState<{
    file: File;
    check: LocalFileCheck;
  } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [serviceError, setServiceError] = useState<string | null>(null);
  const { setCurrent } = useAnalysis();
  const [, navigate] = useLocation();

  const startAnalysis = async () => {
    if (!acknowledged || !selection?.check.valid) return;
    setProcessing(true);
    setServiceError(null);
    const requestId = crypto.randomUUID();
    const [result, inputSha256] = await Promise.all([
      validateWithInferenceService(selection.file, "classification", requestId),
      sha256File(selection.file),
    ]);
    setProcessing(false);
    if (!result.ok) {
      setServiceError(result.message);
      return;
    }
    const server = result.response;
    setCurrent({
      scanId: server.scan_id,
      mode: server.mode,
      fileName: selection.file.name,
      fileSize: selection.file.size,
      sourceFile: selection.file,
      inputSha256,
      previewUrl: selection.check.previewUrl,
      status:
        server.status === "complete"
          ? "ready"
          : server.status === "low_confidence"
            ? "low_confidence"
            : server.status === "incompatible"
              ? "incompatible"
              : "unavailable",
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
        ...selection.check.warnings,
        ...server.warnings,
        ...server.limitations,
        server.uncertainty_reason ?? "",
        server.manual_review_recommended ? text.review : "",
      ].filter(Boolean),
      createdAt: new Date().toISOString(),
    });
    navigate("/results");
  };

  return (
    <ResearchPage>
      <PageIntro
        eyebrow={hindi ? "स्कैन कार्यप्रवाह" : "Scan workflow"}
        title={text.title}
        description={text.intro}
      />
      <div className="scan-workspace">
        <section
          className="research-panel research-panel-pad scan-input"
          aria-busy={processing}
        >
          <div className="scan-panel-heading">
            <span className="research-icon">
              <ImagePlus aria-hidden="true" />
            </span>
            <div>
              <h2 className="research-section-heading">
                {hindi ? "स्कैन इनपुट" : "Scan input"}
              </h2>
              <p className="research-copy">{text.classification}</p>
            </div>
          </div>

          <label className="scan-consent">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={event => {
                setAcknowledged(event.target.checked);
                setSelection(null);
                setServiceError(null);
              }}
              className="mt-1 size-4 shrink-0 accent-primary"
            />
            <span>{text.dataUseLabel}</span>
          </label>

          {acknowledged ? (
            <UploadDropzone
              mode="classification"
              onSelect={(file, check) => {
                setSelection({ file, check });
                setServiceError(null);
              }}
            />
          ) : (
            <div className="scan-upload-placeholder">
              <span className="research-icon">
                <LockKeyhole aria-hidden="true" />
              </span>
              <p>{text.unlockUpload}</p>
            </div>
          )}

          {selection && (
            <section
              className={`scan-file-status ${selection.check.valid ? "scan-file-valid" : "scan-file-invalid"}`}
              aria-live="polite"
            >
              {selection.check.valid ? (
                <CheckCircle2 size={19} aria-hidden="true" />
              ) : (
                <FileWarning size={19} aria-hidden="true" />
              )}
              <div className="min-w-0">
                <h2 className="font-semibold break-all">
                  {selection.file.name}
                </h2>
                <p className="mt-1 text-sm">
                  {(selection.file.size / 1024 / 1024).toFixed(2)} MB ·{" "}
                  {text.classification}
                </p>
                {selection.check.messages.length ? (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-sm">
                    {selection.check.messages.map(message => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm">{text.preliminary}</p>
                )}
                {selection.check.warnings.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-amber-950">
                    {selection.check.warnings.map(warning => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          {serviceError && (
            <div className="scan-file-status scan-file-invalid" role="alert">
              <FileWarning size={19} aria-hidden="true" />
              <div>
                <h2 className="font-semibold">{text.validationFailed}</h2>
                <p className="mt-1 text-sm">{serviceError}</p>
              </div>
            </div>
          )}
          <div className="scan-submit">
            <Button
              type="button"
              onClick={startAnalysis}
              disabled={!acknowledged || !selection?.check.valid || processing}
            >
              {processing ? (
                <>
                  <LoaderCircle
                    className="animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  {text.validating}
                </>
              ) : (
                <>
                  <ScanSearch aria-hidden="true" />
                  {text.proceed}
                  <ArrowRight aria-hidden="true" />
                </>
              )}
            </Button>
          </div>
        </section>

        <aside
          className="research-panel research-panel-pad scan-guidance"
          aria-label={text.modeLabel}
        >
          <div className="scan-panel-heading">
            <span className="research-icon">
              <ShieldCheck aria-hidden="true" />
            </span>
            <h2 className="research-section-heading">
              {hindi ? "इनपुट आवश्यकताएँ" : "Input requirements"}
            </h2>
          </div>
          <dl className="scan-guidance-list">
            <div>
              <dt>{hindi ? "स्वीकृत फ़ाइलें" : "Accepted files"}</dt>
              <dd>{text.classSubtitle}</dd>
            </div>
            <div>
              <dt>{hindi ? "मॉडल का दायरा" : "Model scope"}</dt>
              <dd>{text.classScope}</dd>
            </div>
          </dl>
          <AcademicDisclaimer compact />
        </aside>
      </div>
    </ResearchPage>
  );
}
