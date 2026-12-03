import { ArrowUpRight, Focus } from "lucide-react";
import { useAnimate } from "framer-motion/mini";
import { useEffect } from "react";
import { Link } from "wouter";
import { AcademicDisclaimer } from "@/components/ResearchDisclaimers";
import { ResearchPage } from "@/components/ResearchPage";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

const landing = {
  en: {
    eyebrow: "Neuroimaging research",
    title: ["A clearer view", "of brain MRI."],
    intro:
      "Review a 2D brain MRI slice with experimental classification, a predicted outline, and classifier attention.",
    begin: "Analyse a scan",
    formats: "Authorised 2D images · PNG or JPEG",
    illustration: "Illustrative MRI",
    illustrationAlt:
      "Synthetic illustration of a grayscale axial brain MRI slice",
    training: "Synthetic illustration",
    axial: "Axial view",
    imageType: "2D slice",
  },
  hi: {
    eyebrow: "न्यूरोइमेजिंग शोध",
    title: ["ब्रेन MRI को", "बेहतर ढंग से समझें।"],
    intro:
      "एक 2D ब्रेन MRI स्लाइस के प्रायोगिक वर्गीकरण, अनुमानित रूपरेखा और वर्गीकारक अटेंशन की समीक्षा करें।",
    begin: "स्कैन का विश्लेषण करें",
    formats: "केवल अधिकृत 2D छवियाँ · PNG या JPEG",
    illustration: "MRI का उदाहरण",
    illustrationAlt: "धूसर रंग में अक्षीय ब्रेन MRI स्लाइस का कृत्रिम चित्र",
    training: "कृत्रिम चित्र",
    axial: "अक्षीय दृश्य",
    imageType: "2D स्लाइस",
  },
} as const;

export default function Home() {
  const { language } = useLanguage();
  const text = landing[language];
  const [hero, animate] = useAnimate<HTMLElement>();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = animate(
      hero.current,
      { opacity: [0.88, 1], transform: ["translateY(7px)", "translateY(0)"] },
      { duration: 0.28, ease: "easeOut" }
    );
    return () => animation.stop();
  }, [animate, hero]);

  return (
    <ResearchPage className="overview-page">
      <section className="overview-hero" ref={hero}>
        <div className="overview-intro">
          <p className="research-eyebrow">{text.eyebrow}</p>
          <h1>
            {text.title[0]}
            <br />
            {text.title[1]}
          </h1>
          <p className="overview-deck">{text.intro}</p>
          <div className="overview-actions">
            <Button asChild size="lg">
              <Link href="/analyse">
                {text.begin}
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <p className="overview-formats">{text.formats}</p>
        </div>
        <figure className="research-viewer overview-viewer">
          <div className="research-viewer-bar">
            <span className="inline-flex items-center gap-2">
              <Focus size={15} aria-hidden="true" />
              {text.illustration}
            </span>
            <span className="viewer-illustration-label">{text.training}</span>
          </div>
          <div className="research-viewer-image overview-viewer-image">
            <img
              src="/assets/illustrative-axial.webp"
              width={1133}
              height={850}
              alt={text.illustrationAlt}
              fetchPriority="high"
            />
            <span
              className="viewer-corner viewer-corner-tl"
              aria-hidden="true"
            />
            <span
              className="viewer-corner viewer-corner-br"
              aria-hidden="true"
            />
            <span className="viewer-grid" aria-hidden="true" />
          </div>
          <figcaption className="research-viewer-bar">
            <span>{text.axial}</span>
            <span>{text.imageType}</span>
          </figcaption>
        </figure>
      </section>

      <AcademicDisclaimer compact />
    </ResearchPage>
  );
}
