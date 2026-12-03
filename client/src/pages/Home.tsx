import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Focus,
  Layers3,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import { useAnimate } from "framer-motion/mini";
import { useEffect } from "react";
import { Link } from "wouter";
import { AcademicDisclaimer } from "@/components/ResearchDisclaimers";
import { ResearchPage } from "@/components/ResearchPage";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { copyFor } from "@/contexts/pageCopy";

const icons = [ScanLine, Layers3, ShieldCheck];

const landing = {
  en: {
    eyebrow: "Neuroimaging research",
    title: ["A clearer view", "of brain MRI."],
    intro:
      "Review a 2D brain MRI slice with experimental classification, a predicted outline, and evidence that puts the result in context.",
    begin: "Analyse a scan",
    methods: "View methodology",
    illustration: "Illustrative MRI",
    illustrationAlt:
      "Synthetic illustration of a grayscale axial brain MRI slice",
    training: "Synthetic illustration",
    axial: "Axial view",
    imageType: "2D slice",
    workflow: "Research workflow",
    workflows: [
      [
        "Select an authorised image",
        "Use a non-sensitive PNG or JPEG research image.",
      ],
      [
        "Review the model output",
        "Inspect the classifier score, 2D outline and attention map.",
      ],
      [
        "Check the supporting evidence",
        "Review uncertainty and what the study can establish.",
      ],
    ],
    capabilities: "Current capabilities",
    modeA: "Mode A is available",
    modeB: "Mode B is unavailable",
    modeBDetail:
      "Full-volume segmentation, physical measurements and 3D geometry remain unavailable.",
  },
  hi: {
    eyebrow: "न्यूरोइमेजिंग शोध",
    title: ["ब्रेन MRI को", "बेहतर ढंग से समझें।"],
    intro:
      "एक 2D ब्रेन MRI स्लाइस के प्रायोगिक वर्गीकरण, अनुमानित रूपरेखा और सहायक साक्ष्य की समीक्षा करें।",
    begin: "स्कैन का विश्लेषण करें",
    methods: "कार्यप्रणाली देखें",
    illustration: "MRI का उदाहरण",
    illustrationAlt: "धूसर रंग में अक्षीय ब्रेन MRI स्लाइस का कृत्रिम चित्र",
    training: "कृत्रिम चित्र",
    axial: "अक्षीय दृश्य",
    imageType: "2D स्लाइस",
    workflow: "शोध कार्यप्रवाह",
    workflows: [
      ["अधिकृत छवि चुनें", "गैर-संवेदनशील PNG या JPEG शोध छवि का उपयोग करें।"],
      [
        "मॉडल आउटपुट की समीक्षा करें",
        "वर्गीकारक स्कोर, 2D रूपरेखा और अटेंशन मैप देखें।",
      ],
      ["सहायक साक्ष्य जाँचें", "अनिश्चितता और अध्ययन की सीमाएँ समझें।"],
    ],
    capabilities: "वर्तमान क्षमताएँ",
    modeA: "मोड A उपलब्ध है",
    modeB: "मोड B अनुपलब्ध है",
    modeBDetail:
      "पूर्ण-वॉल्यूम सेगमेंटेशन, भौतिक माप और 3D ज्यामिति अनुपलब्ध हैं।",
  },
} as const;

export default function Home() {
  const { language } = useLanguage();
  const text = landing[language];
  const evidence = copyFor(language).home;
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
            <Button asChild size="lg" variant="outline">
              <Link href="/methodology">
                {text.methods}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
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

      <section className="research-rule">
        <h2 className="research-section-heading">{text.workflow}</h2>
        <ol className="overview-workflow">
          {text.workflows.map(([title, detail], index) => {
            const Icon = icons[index];
            return (
              <li key={title}>
                <span className="research-icon">
                  <Icon aria-hidden="true" />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p className="research-copy">{detail}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="research-panel research-panel-pad overview-capabilities">
        <div>
          <h2 className="research-section-heading">{text.capabilities}</h2>
          <Button asChild variant="link" className="h-auto p-0 mt-2">
            <Link href="/performance">
              {evidence.evidence}
              <ArrowDownRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
        <div>
          <h3>
            <span className="workspace-status-dot" aria-hidden="true" />
            {text.modeA}
          </h3>
          <p className="research-copy">{evidence.features[0][1]}</p>
        </div>
        <div>
          <h3>
            <span className="overview-inactive-dot" aria-hidden="true" />
            {text.modeB}
          </h3>
          <p className="research-copy">{text.modeBDetail}</p>
        </div>
      </section>
      <AcademicDisclaimer compact />
    </ResearchPage>
  );
}
