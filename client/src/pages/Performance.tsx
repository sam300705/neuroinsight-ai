import { BarChart3, FileWarning, Layers3 } from "lucide-react";
import { AcademicDisclaimer } from "@/components/ResearchDisclaimers";
import { PageIntro, ResearchPage } from "@/components/ResearchPage";
import { copyFor } from "@/contexts/pageCopy";
import { useLanguage } from "@/contexts/LanguageContext";

const icons = [BarChart3, Layers3];

export default function Performance() {
  const { language } = useLanguage();
  const text = copyFor(language).performance;
  return (
    <ResearchPage>
      <PageIntro title={text.title} description={text.intro} />
      <section className="research-panel research-panel-pad">
        <h2 className="research-section-heading mb-5">
          {language === "hi" ? "मॉडल संरचना" : "Model configuration"}
        </h2>
        <div className="research-list">
          {text.cards.map(([title, detail], index) => {
            const Icon = icons[index];
            return (
              <article key={title} className="flex gap-3">
                <span className="research-icon">
                  <Icon aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="research-copy mt-1 max-w-3xl">{detail}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950">
        <FileWarning className="size-5 shrink-0" aria-hidden="true" />
        <div>
          <h2 className="font-semibold">{text.unavailable}</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6">
            {text.unavailableDetail}
          </p>
        </div>
      </section>
      <AcademicDisclaimer compact />
    </ResearchPage>
  );
}
