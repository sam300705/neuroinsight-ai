import { Database, Layers3, ShieldCheck } from "lucide-react";
import {
  AcademicDisclaimer,
  GradCamDisclaimer,
} from "@/components/ResearchDisclaimers";
import { PageIntro, ResearchPage } from "@/components/ResearchPage";
import { copyFor } from "@/contexts/pageCopy";
import { useLanguage } from "@/contexts/LanguageContext";

const icons = [Database, Layers3, ShieldCheck];

export default function Methodology() {
  const { language } = useLanguage();
  const text = copyFor(language).methodology;
  return (
    <ResearchPage>
      <PageIntro title={text.title} description={text.intro} />
      <div className="research-reading-grid">
        <section className="research-panel research-panel-pad">
          <h2 className="research-section-heading mb-5">
            {language === "hi" ? "विश्लेषण पाइपलाइन" : "Analysis pipeline"}
          </h2>
          <ol className="research-list pipeline-list">
            {text.steps.map(([title, detail], index) => (
              <li key={title}>
                <span className="pipeline-step" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="research-copy mt-1">{detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <aside className="research-panel research-panel-pad">
          <h2 className="research-section-heading mb-5">
            {language === "hi" ? "सुरक्षा उपाय" : "Safeguards"}
          </h2>
          <ul className="research-list">
            {text.cards.map(([title, detail], index) => {
              const Icon = icons[index];
              return (
                <li className="flex gap-3" key={title}>
                  <span className="research-icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="research-copy mt-1">{detail}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
      <GradCamDisclaimer />
      <AcademicDisclaimer compact />
    </ResearchPage>
  );
}
