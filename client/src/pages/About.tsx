import { ArrowRight, BrainCircuit, Code2, HeartHandshake } from "lucide-react";
import { Link } from "wouter";
import { AcademicDisclaimer } from "@/components/ResearchDisclaimers";
import { PageIntro, ResearchPage } from "@/components/ResearchPage";
import { Button } from "@/components/ui/button";
import { copyFor } from "@/contexts/pageCopy";
import { useLanguage } from "@/contexts/LanguageContext";

const icons = [BrainCircuit, Code2, HeartHandshake];

export default function About() {
  const { language, t } = useLanguage();
  const text = copyFor(language).about;
  return (
    <ResearchPage>
      <PageIntro title={text.title} description={text.intro} />
      <section className="research-panel research-panel-pad">
        <h2 className="research-section-heading mb-5">
          {language === "hi" ? "परियोजना के उद्देश्य" : "Project objectives"}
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
                  <p className="research-copy mt-1">{detail}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link href="/methodology">
            {t("methodology")}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/evidence">
            {t("evidence")}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <AcademicDisclaimer compact />
    </ResearchPage>
  );
}
