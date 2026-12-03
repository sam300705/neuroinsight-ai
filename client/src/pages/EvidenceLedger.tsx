import {
  CheckCircle2,
  CircleDashed,
  Download,
  Network,
  ShieldQuestion,
} from "lucide-react";
import { useMemo, useState } from "react";
import { PageIntro, ResearchPage } from "@/components/ResearchPage";
import { Button } from "@/components/ui/button";
import { AcademicDisclaimer } from "@/components/ResearchDisclaimers";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  evidenceLedger,
  evidenceStateCounts,
  exportEvidenceLedger,
  type EvidenceState,
} from "@/lib/evidenceLedger";
import { evidenceGraph, exportEvidenceGraph } from "@/lib/evidenceGraph";

const copy = {
  en: {
    eyebrow: "Historical EXP-005",
    title: "Research evidence ledger",
    intro:
      "A versioned, exportable factsheet for the historical EXP-005 research release. It deliberately avoids a single trust score because strong evidence in one dimension must not hide a missing external, subgroup, OOD, or prospective evaluation.",
    demonstrated: "Demonstrated",
    conditional: "Conditional",
    notEstablished: "Not established",
    all: "All evidence",
    export: "Export ledger JSON",
    exportGraph: "Export evidence graph",
    evidence: "Evidence",
    boundary: "Claim boundary",
    guidance: "Reporting-aligned, not compliance-certified",
    guidanceDetail:
      "The structure is inspired by transparency and reproducibility principles in CLAIM 2024 and TRIPOD+AI. NeuroInsight does not claim formal checklist compliance, regulatory approval, or clinical readiness.",
    claimPolicy: "Evidence policy",
    claimPolicyDetail:
      "Code existence is not enough. A capability is marked demonstrated only when the repository contains the corresponding implementation and declared release evidence. Environment-dependent capabilities stay conditional. Missing scientific evidence stays visible as not established.",
    graphTitle: "Evidence provenance graph",
    graphIntro:
      "Trace how audited data, the EXP-005 experiment, calibration, runtime, release truth, and portable result evidence relate. Connectivity is provenance, not a trust score.",
    graphRelations: "Declared relationships",
  },
  hi: {
    eyebrow: "Historical EXP-005",
    title: "हर capability के साथ उसका evidence दिखेगा — missing evidence भी",
    intro:
      "ऐतिहासिक EXP-005 शोध रिलीज़ के लिए versioned, exportable factsheet। एक single trust score जानबूझकर नहीं दिया जाता, क्योंकि एक dimension की strong evidence external, subgroup, OOD या prospective evaluation की कमी को छिपा नहीं सकती।",
    demonstrated: "Demonstrated",
    conditional: "Conditional",
    notEstablished: "Not established",
    all: "सभी evidence",
    export: "Ledger JSON export करें",
    exportGraph: "Evidence graph export करें",
    evidence: "Evidence",
    boundary: "Claim boundary",
    guidance: "Reporting-aligned, compliance-certified नहीं",
    guidanceDetail:
      "Structure CLAIM 2024 और TRIPOD+AI की transparency/reproducibility principles से inspired है। NeuroInsight formal checklist compliance, regulatory approval या clinical readiness claim नहीं करता।",
    claimPolicy: "Evidence policy",
    claimPolicyDetail:
      "केवल code होना पर्याप्त नहीं है। Capability को demonstrated तभी mark किया जाता है जब repository में implementation और declared release evidence दोनों हों। Environment-dependent capabilities conditional रहती हैं और missing scientific evidence not established के रूप में visible रहती है।",
    graphTitle: "Evidence provenance graph",
    graphIntro:
      "Audited data, EXP-005 experiment, calibration, runtime, release truth और portable result evidence का संबंध trace करें। Connectivity provenance है, trust score नहीं।",
    graphRelations: "Declared relationships",
  },
} as const;

const stateOrder: Array<EvidenceState | "all"> = [
  "all",
  "demonstrated",
  "conditional",
  "not_established",
];
const stateStyles: Record<EvidenceState, string> = {
  demonstrated: "border-emerald-200 bg-emerald-50 text-emerald-950",
  conditional: "border-amber-200 bg-amber-50 text-amber-950",
  not_established: "border-slate-200 bg-slate-50 text-slate-800",
};

function downloadJson(fileName: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function EvidenceLedger() {
  const { language } = useLanguage();
  const text = copy[language];
  const [filter, setFilter] = useState<EvidenceState | "all">("all");
  const counts = evidenceStateCounts();
  const entries = useMemo(
    () =>
      filter === "all"
        ? evidenceLedger
        : evidenceLedger.filter(entry => entry.state === filter),
    [filter]
  );
  const labelFor = (state: EvidenceState | "all") =>
    state === "all"
      ? text.all
      : state === "demonstrated"
        ? text.demonstrated
        : state === "conditional"
          ? text.conditional
          : text.notEstablished;
  const countFor = (state: EvidenceState | "all") =>
    state === "all" ? evidenceLedger.length : counts[state];

  return (
    <ResearchPage>
      <PageIntro
        eyebrow={text.eyebrow}
        title={text.title}
        description={text.intro}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                downloadJson(
                  "neuroinsight-evidence-ledger-2026-09-11.json",
                  exportEvidenceLedger()
                )
              }
            >
              <Download aria-hidden="true" />
              {text.export}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                downloadJson(
                  "neuroinsight-evidence-graph-2026-09-11.json",
                  exportEvidenceGraph()
                )
              }
            >
              <Network aria-hidden="true" />
              {text.exportGraph}
            </Button>
          </>
        }
      />
      <dl className="research-panel evidence-summary">
        {(["demonstrated", "conditional", "not_established"] as const).map(
          state => (
            <div key={state}>
              <dt>
                <StateIcon state={state} />
                {labelFor(state)}
              </dt>
              <dd>{countFor(state)}</dd>
            </div>
          )
        )}
      </dl>

      <section className="research-panel research-panel-pad">
        <h2 className="research-section-heading">
          {language === "hi" ? "साक्ष्य दावे" : "Evidence claims"}
        </h2>
        <div
          className="evidence-filters"
          role="group"
          aria-label="Evidence filter"
        >
          {stateOrder.map(state => (
            <Button
              key={state}
              type="button"
              size="sm"
              variant={filter === state ? "default" : "outline"}
              onClick={() => setFilter(state)}
              aria-pressed={filter === state}
            >
              {labelFor(state)}{" "}
              <span className="font-mono text-xs">{countFor(state)}</span>
            </Button>
          ))}
        </div>
        <div className="research-list mt-5" aria-live="polite">
          {entries.map(entry => (
            <article key={entry.id} className="evidence-entry">
              <div>
                <p className="research-eyebrow mb-1">{entry.category}</p>
                <h3 className="font-semibold">{entry.title}</h3>
                <span className={`evidence-state ${stateStyles[entry.state]}`}>
                  <StateIcon state={entry.state} />
                  {labelFor(entry.state)}
                </span>
              </div>
              <dl className="evidence-claim-detail">
                <div>
                  <dt>{text.evidence}</dt>
                  <dd>{entry.evidence}</dd>
                </div>
                <div>
                  <dt>{text.boundary}</dt>
                  <dd>{entry.boundary}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>

      <section className="research-panel research-panel-pad">
        <div className="flex items-start gap-3">
          <span className="research-icon">
            <Network aria-hidden="true" />
          </span>
          <div>
            <h2 className="research-section-heading">{text.graphTitle}</h2>
            <p className="research-copy mt-2">{text.graphIntro}</p>
          </div>
        </div>
        <ul className="evidence-graph mt-5">
          {evidenceGraph.nodes.map(node => (
            <li key={node.id}>
              <span className="research-eyebrow mb-1">{node.kind}</span>
              <h3 className="font-semibold">{node.label}</h3>
              <p className="research-copy mt-1">{node.detail}</p>
            </li>
          ))}
        </ul>
        <details className="research-rule mt-5">
          <summary className="cursor-pointer font-semibold">
            {text.graphRelations}
          </summary>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {evidenceGraph.edges.map(edge => (
              <li
                key={`${edge.from}-${edge.to}-${edge.relation}`}
                className="research-copy break-words"
              >
                <code>{edge.from}</code> <span aria-hidden="true">→</span>{" "}
                <code>{edge.to}</code> · {edge.relation}
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section className="research-reading-grid research-rule">
        <div>
          <h2 className="font-semibold">{text.guidance}</h2>
          <p className="research-copy mt-2">{text.guidanceDetail}</p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <a
              className="text-primary hover:underline"
              href="https://doi.org/10.1148/ryai.240300"
              target="_blank"
              rel="noreferrer"
            >
              CLAIM 2024 ↗
            </a>
            <a
              className="text-primary hover:underline"
              href="https://doi.org/10.1136/bmj-2023-078378"
              target="_blank"
              rel="noreferrer"
            >
              TRIPOD+AI ↗
            </a>
          </div>
        </div>
        <div>
          <h2 className="font-semibold">{text.claimPolicy}</h2>
          <p className="research-copy mt-2">{text.claimPolicyDetail}</p>
        </div>
      </section>
      <AcademicDisclaimer compact />
    </ResearchPage>
  );
}

function StateIcon({ state }: { state: EvidenceState }) {
  const Icon =
    state === "demonstrated"
      ? CheckCircle2
      : state === "conditional"
        ? CircleDashed
        : ShieldQuestion;
  return <Icon className="size-4 shrink-0" aria-hidden="true" />;
}
