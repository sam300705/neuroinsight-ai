import {
  AlertTriangle,
  ImageOff,
  LoaderCircle,
  Save,
  ScanLine,
  ShieldAlert,
} from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { V32Result, findingLabel } from "@/components/V32Result";
import { v32FindingSummarySchema } from "@shared/v32Finding";
import { ChatPanel } from "@/components/ChatPanel";
import { PageIntro, ResearchPage } from "@/components/ResearchPage";
import { Button } from "@/components/ui/button";
import { AcademicDisclaimer } from "@/components/ResearchDisclaimers";
import { useAnalysis } from "@/contexts/AnalysisContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { UnavailableGeometry } from "@/components/UnavailableGeometry";
import { GradCamOverlay } from "@/components/GradCamOverlay";
import { copyFor } from "@/contexts/pageCopy";
import { useLanguage } from "@/contexts/LanguageContext";
import { generateResearchReport } from "@/lib/inferenceApi";
import { trpc } from "@/lib/trpc";
import { startLogin } from "@/const";

const classLabel: Record<string, string> = {
  glioma: "Glioma",
  meningioma: "Meningioma",
  pituitary: "Pituitary tumor",
  no_tumor: "No tumor",
};

export default function Results() {
  const { language } = useLanguage();
  const text = copyFor(language).results;
  const { current } = useAnalysis();
  const auth = useAuth();
  const utils = trpc.useUtils();
  const saveResult = trpc.scans.saveResult.useMutation();
  const registerArtifact = trpc.scans.registerArtifact.useMutation();
  const [persistenceState, setPersistenceState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [persistenceMessage, setPersistenceMessage] = useState<string | null>(
    null
  );
  if (!current)
    return (
      <ResearchPage>
        <PageIntro
          title={text.title}
          eyebrow={language === "hi" ? "परिणाम समीक्षा" : "Result review"}
        />
        <section className="research-panel research-empty">
          <span className="research-icon">
            <ImageOff aria-hidden="true" />
          </span>
          <h2 className="research-section-heading mt-4">{text.emptyTitle}</h2>
          <p className="research-copy mt-2">{text.emptyDetail}</p>
          <Button asChild className="mt-5">
            <Link href="/analyse">{text.analyse}</Link>
          </Button>
        </section>
        <AcademicDisclaimer compact />
      </ResearchPage>
    );
  const realClassification =
    current.mode === "classification" &&
    Boolean(
      current.predictedClass && typeof current.modelConfidenceScore === "number"
    );
  const finding = current.serverResponse?.finding;
  const lowConfidence = current.status === "low_confidence";
  const canPersist =
    current.mode === "classification" &&
    Boolean(current.serverResponse && realClassification);
  const canPersistDerivedArtifacts =
    canPersist && Boolean(current.serverResponse?.analysis_receipt);
  const persistDerivedArtifacts = async () => {
    if (!current.serverResponse || !canPersist) return;
    if (!auth.isAuthenticated) {
      startLogin();
      return;
    }
    setPersistenceState("saving");
    setPersistenceMessage(null);
    const response = current.serverResponse;
    try {
      await saveResult.mutateAsync({
        scanId: response.scan_id,
        mode: "classification",
        status: response.status,
        modelVersion: response.model_version,
        processingTimeMs: response.processing_time_ms,
        predictedClass: response.predicted_class ?? undefined,
        confidenceScore: response.model_confidence_score ?? undefined,
        calibrated: Boolean(response.calibrated),
        uncertaintyReason: response.uncertainty_reason ?? undefined,
        manualReviewRecommended: response.manual_review_recommended,
        measurement: {
          kind: response.measurement.kind,
          pixelCount: response.measurement.pixel_count ?? undefined,
          voxelCount: response.measurement.voxel_count ?? undefined,
          occupancyPercent: response.measurement.occupancy_percent ?? undefined,
          value: response.measurement.value ?? undefined,
          unit: response.measurement.unit ?? undefined,
          metadataConfirmed: response.measurement.metadata_confirmed,
          limitation: response.measurement.limitation,
          finding: response.finding
            ? v32FindingSummarySchema.parse(response.finding)
            : undefined,
        },
        warnings: [...response.warnings, ...response.limitations],
      });
      const report = await generateResearchReport(response);
      if (!report.ok) throw new Error(report.message);
      await registerArtifact.mutateAsync({
        scanId: response.scan_id,
        artifactType: "report",
        contentType: "application/pdf",
        fileName: `neuroinsight-${response.scan_id}.pdf`,
        base64: report.base64,
      });
      if (!response.finding && response.grad_cam_png_base64)
        await registerArtifact.mutateAsync({
          scanId: response.scan_id,
          artifactType: "grad_cam",
          contentType: "image/png",
          fileName: `neuroinsight-${response.scan_id}-grad-cam.png`,
          base64: response.grad_cam_png_base64,
        });
      await utils.scans.list.invalidate();
      setPersistenceState("saved");
      setPersistenceMessage(text.savedMessage);
    } catch {
      setPersistenceState("error");
      setPersistenceMessage(text.saveError);
    }
  };
  return (
    <ResearchPage>
      <PageIntro
        title={
          finding ? findingLabel(finding.final_label, language) : text.title
        }
        eyebrow={language === "hi" ? "परिणाम समीक्षा" : "Result review"}
        description={
          <>
            {text.scanId}{" "}
            <code className="break-all text-sm">{current.scanId}</code>
          </>
        }
        actions={
          <span className="result-review-pill">
            <AlertTriangle className="size-4" aria-hidden="true" />
            {text.manual}
          </span>
        }
      />
      <AcademicDisclaimer compact />
      {finding && current.serverResponse ? (
        <V32Result
          analysis={{ ...current.serverResponse, finding }}
          previewUrl={current.previewUrl}
        />
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
            <section className="research-panel research-panel-pad">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <ScanLine className="size-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent-foreground">
                    {current.mode === "classification"
                      ? text.classMode
                      : text.segmentMode}
                  </p>
                  <h2 className="font-semibold">{current.fileName}</h2>
                </div>
              </div>
              {current.previewUrl && (
                <img
                  src={current.previewUrl}
                  alt={text.preview}
                  className="mt-5 max-h-96 w-full rounded-xl bg-slate-950 object-contain"
                />
              )}
              {!current.previewUrl && (
                <div className="mt-5 grid min-h-64 place-items-center rounded-xl bg-slate-100 text-center text-sm text-slate-600">
                  {text.noPreview}
                </div>
              )}
            </section>
            <section
              className={`rounded-2xl border p-6 shadow-sm ${realClassification && !lowConfidence ? "border-teal-200 bg-teal-50" : "border-amber-200 bg-amber-50"}`}
            >
              <ShieldAlert
                className={`size-6 ${realClassification && !lowConfidence ? "text-teal-800" : "text-amber-800"}`}
              />
              <h2
                className={`mt-4 text-xl font-semibold ${realClassification && !lowConfidence ? "text-foreground" : "text-amber-950"}`}
              >
                {realClassification
                  ? lowConfidence
                    ? text.reviewResult
                    : text.experimentalResult
                  : text.unavailable}
              </h2>
              <p
                className={`mt-3 text-sm leading-6 ${realClassification && !lowConfidence ? "text-accent-foreground" : "text-amber-900"}`}
              >
                {realClassification
                  ? "This system is not a medical diagnosis and must not replace a qualified radiologist."
                  : text.unavailableDetail}
              </p>
              <ul
                className={`mt-4 space-y-2 text-sm ${realClassification && !lowConfidence ? "text-foreground" : "text-amber-950"}`}
              >
                {current.messages.map(message => (
                  <li key={message} className="flex gap-2">
                    <span aria-hidden="true">•</span>
                    {message}
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <section className="research-panel research-panel-pad">
            <h2 className="text-xl font-semibold">{text.contract}</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                  {text.prediction}
                </p>
                <p className="mt-2 font-medium text-slate-700">
                  {realClassification
                    ? classLabel[current.predictedClass!]
                    : text.noClassifier}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                  {text.confidence}
                </p>
                <p className="mt-2 font-medium text-slate-700">
                  {realClassification
                    ? `${(current.modelConfidenceScore! * 100).toFixed(1)}%${current.calibrated ? ` · ${text.scoreCalibrated}` : ""}`
                    : text.noProbability}
                </p>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  {realClassification ? text.scoreNote : ""}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                  {text.measurement}
                </p>
                <p className="mt-2 font-medium text-slate-700">{text.noMask}</p>
              </div>
            </div>
          </section>
        </>
      )}
      {canPersist && (
        <section
          className="research-panel research-panel-pad"
          aria-live="polite"
        >
          <h2 className="font-semibold text-foreground">
            {canPersistDerivedArtifacts
              ? text.saveTitle
              : text.reportUnavailableTitle}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-accent-foreground">
            {canPersistDerivedArtifacts
              ? text.saveDetail
              : text.reportUnavailableDetail}
          </p>
          {canPersistDerivedArtifacts && (
            <>
              <button
                type="button"
                onClick={persistDerivedArtifacts}
                disabled={
                  persistenceState === "saving" || persistenceState === "saved"
                }
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {persistenceState === "saving" ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" />
                    {text.saving}
                  </>
                ) : (
                  <>
                    <Save className="size-4" />
                    {auth.isAuthenticated
                      ? persistenceState === "saved"
                        ? text.saved
                        : text.save
                      : text.signInSave}
                  </>
                )}
              </button>
              {persistenceMessage && (
                <p
                  className={`mt-3 text-sm ${persistenceState === "error" ? "text-rose-800" : "text-accent-foreground"}`}
                  role={persistenceState === "error" ? "alert" : undefined}
                >
                  {persistenceMessage}
                </p>
              )}
            </>
          )}
        </section>
      )}
      {current.mode === "classification" ? (
        !finding && (
          <GradCamOverlay sourceUrl={current.gradCamDataUrl ?? undefined} />
        )
      ) : (
        <section className="space-y-4">
          <UnavailableGeometry />
        </section>
      )}
      <ChatPanel />
    </ResearchPage>
  );
}
