import { BarChart3, FileWarning } from "lucide-react";
import { AcademicDisclaimer } from "@/components/ResearchDisclaimers";
import { copyFor } from "@/contexts/pageCopy";
import { useLanguage } from "@/contexts/LanguageContext";

export default function Performance() {
  const { language } = useLanguage();
  const text = copyFor(language).performance;
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div><h1 className="text-3xl font-semibold tracking-tight">{text.title}</h1><p className="mt-3 max-w-3xl leading-7 text-muted-foreground">{text.intro}</p></div>
      <AcademicDisclaimer />
      <section className="rounded-2xl border border-review-border bg-review p-6"><div className="flex gap-3"><FileWarning className="size-6 shrink-0 text-review-foreground" /><div><h2 className="text-lg font-semibold text-review-foreground">{text.unavailable}</h2><p className="mt-2 text-sm leading-6 text-review-foreground">{text.unavailableDetail}</p></div></div></section>
      <div className="grid gap-4 sm:grid-cols-2">{text.cards.map(([title, detail], index) => <section key={title} className="rounded-2xl border border-border bg-card p-6 shadow-sm"><BarChart3 className={`size-6 ${index === 0 ? "text-accent-foreground" : "text-violet-700"}`} /><h2 className="mt-3 font-semibold">{title}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{detail}</p></section>)}</div>
    </div>
  );
}
