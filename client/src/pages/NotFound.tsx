import { FileQuestion, Home } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { PageIntro, ResearchPage } from "@/components/ResearchPage";
import { copyFor } from "@/contexts/pageCopy";
import { useLanguage } from "@/contexts/LanguageContext";

export default function NotFound() {
  const { language } = useLanguage();
  const text = copyFor(language).notFound;
  return (
    <ResearchPage>
      <PageIntro title={text.title} description={text.detail} />
      <section className="research-panel research-empty">
        <span className="research-icon">
          <FileQuestion aria-hidden="true" />
        </span>
        <Button asChild className="mt-5">
          <Link href="/">
            <Home aria-hidden="true" />
            {text.home}
          </Link>
        </Button>
      </section>
    </ResearchPage>
  );
}
