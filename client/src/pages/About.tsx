import {
  ChevronRight,
  BrainCircuit,
  Code2,
  HeartHandshake,
} from "lucide-react";
import { Link } from "wouter";
import { AcademicDisclaimer } from "@/components/ResearchDisclaimers";
import { PageIntro, ResearchPage } from "@/components/ResearchPage";
import { copyFor } from "@/contexts/pageCopy";
import { useLanguage } from "@/contexts/LanguageContext";
import { projectLinks } from "@/lib/projectLinks";

const icons = [BrainCircuit, Code2, HeartHandshake];

export default function About() {
  const { language, t } = useLanguage();
  const text = copyFor(language).about;
  return (
    <ResearchPage>
      <PageIntro title={t("about")} description={text.intro} />
      <nav
        className="research-panel research-panel-pad"
        aria-labelledby="project-links-title"
      >
        <h2 id="project-links-title" className="research-section-heading mb-3">
          {language === "hi" ? "शोध और सुरक्षा" : "Research and safeguards"}
        </h2>
        <ul className="project-links">
          {projectLinks.map(({ href, key }) => (
            <li key={href}>
              <Link href={href} className="project-link">
                <span>{t(key)}</span>
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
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
      <AcademicDisclaimer compact />
    </ResearchPage>
  );
}
