import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { exportEvidenceGraph } from "@/lib/evidenceGraph";
import { exportEvidenceLedger } from "@/lib/evidenceLedger";
import { exportExperimentComparison } from "@/lib/experimentComparison";
import { EXP005_MODEL_VERSION } from "@/lib/researchPassport";
import EvidenceLedger from "@/pages/EvidenceLedger";
import { CalibrationEvidencePanel } from "./CalibrationEvidencePanel";
import { ExperimentArena } from "./ExperimentArena";

const locale = vi.hoisted(() => ({ language: "en" }));
vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: () => locale }));

describe("Historical research evidence", () => {
  it.each(["en", "hi"])("distinguishes archived metrics from v3.2 in %s", language => {
    locale.language = language;
    const page = renderToStaticMarkup(createElement(EvidenceLedger));
    expect(page).toContain(language === "en" ? "EXP-005 research archive" : "EXP-005 शोध संग्रह");
    expect(page).toMatch(/889.*0\.55.*v3\.2.*EfficientNetV2-S.*0\.90/);
    expect(renderToStaticMarkup(createElement(ExperimentArena))).toContain("v3.2");
  });

  it("only renders the EXP-005 calibration panel for that model", () => {
    const render = (model_version: string) => renderToStaticMarkup(createElement(CalibrationEvidencePanel, {
      analysis: {
        request_id: "test", scan_id: "test", mode: "classification", status: "complete",
        model_version, processing_time_ms: 1, manual_review_recommended: true,
        calibrated: true, model_confidence_score: 0.85, warnings: [], limitations: [],
        measurement: { kind: "unavailable", metadata_confirmed: false, limitation: "Test" },
      },
    }));
    expect(render("neuroinsight-ai-v3.2")).toBe("");
    expect(render(EXP005_MODEL_VERSION)).toContain("EXP-005");
  });

  it("keeps the archive scope in downloaded evidence", () => {
    const comparison = exportExperimentComparison();
    expect(comparison.promotion_review.incumbent.releaseStatus).toBe("historical_mode_a");
    for (const file of [exportEvidenceGraph(), exportEvidenceLedger(), comparison]) {
      expect(file.note).toMatch(/Historical.*EXP-005.*v3\.2/);
    }
  });
});
