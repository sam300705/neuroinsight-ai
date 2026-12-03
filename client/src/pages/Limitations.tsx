import { ShieldAlert, TriangleAlert } from "lucide-react";
import { AcademicDisclaimer } from "@/components/ResearchDisclaimers";
import { PageIntro, ResearchPage } from "@/components/ResearchPage";
import { copyFor } from "@/contexts/pageCopy";
import { useLanguage } from "@/contexts/LanguageContext";

export default function Limitations() {
  const { language } = useLanguage();
  const text = copyFor(language).limitations;
  return (
    <ResearchPage>
      <PageIntro title={text.title} description={text.intro} />
      <div className="research-reading-grid">
        <section className="research-panel research-panel-pad">
          <h2 className="research-section-heading mb-5">
            {language === "hi"
              ? "व्याख्या की सीमाएँ"
              : "Interpretation boundaries"}
          </h2>
          <ul className="research-list">
            {text.items.map(item => (
              <li key={item} className="flex gap-3">
                <TriangleAlert
                  className="mt-0.5 size-5 shrink-0 text-amber-800"
                  aria-hidden="true"
                />
                <p className="research-copy">{item}</p>
              </li>
            ))}
          </ul>
        </section>
        <aside className="research-panel research-panel-pad">
          <span className="research-icon">
            <ShieldAlert aria-hidden="true" />
          </span>
          <p className="research-copy my-4">{text.conclusion}</p>
          <AcademicDisclaimer compact />
        </aside>
      </div>
    </ResearchPage>
  );
}
