import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ScanLine,
  History,
  Activity,
  ShieldAlert,
} from "lucide-react";
import { Link } from "wouter";
import { AcademicDisclaimer } from "@/components/ResearchDisclaimers";
import { copyFor } from "@/contexts/pageCopy";
import { useLanguage } from "@/contexts/LanguageContext";

function BrainStudy() {
  return (
    <svg
      className="ni-study"
      aria-hidden="true"
      viewBox="0 0 400 340"
      fill="none"
    >
      <defs>
        <pattern
          id="ni-grid"
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path d="M20 0H0V20" stroke="#6fffe4" strokeOpacity=".13" />
        </pattern>
        <linearGradient id="ni-ink" x2=".35" y2="1">
          <stop stopColor="#baffea" />
          <stop offset="1" stopColor="#28b8cb" />
        </linearGradient>
        <g id="ni-lobe" stroke="url(#ni-ink)" strokeWidth="1.1">
          {Array.from({ length: 26 }, (_, i) => (
            <path
              key={i}
              opacity={0.94 - i * 0.023}
              transform={`translate(137 170) scale(${1 - i * 0.032} ${1 - i * 0.033}) rotate(${i * 1.4}) translate(-137 -170)`}
              d="M193 62 C193 22 158 30 146 50 Q117 48 111 79 Q85 89 91 116 C69 136 82 158 78 173 Q68 193 87 212 C83 235 99 250 111 255 Q118 286 144 286 C159 310 197 309 193 269 Q188 241 194 223 C194 197 164 202 160 184 C156 161 187 157 192 124 Q197 108 189 95 Z"
            />
          ))}
        </g>
      </defs>
      <rect width="400" height="340" fill="url(#ni-grid)" />
      <g stroke="#81f8df" strokeOpacity=".32">
        <circle cx="200" cy="170" r="151" strokeDasharray="2 5" />
        <circle cx="200" cy="170" r="138" />
        <path d="M200 0V340M20 170H380" strokeDasharray="4 6" />
        <path d="M46 56V33H69M331 33H354V56M46 284V307H69M331 307H354V284" />
      </g>
      <use href="#ni-lobe" />
      <use href="#ni-lobe" transform="translate(400 0) scale(-1 1)" />
      <g className="ni-beam" stroke="#91ffe7">
        <path d="M40 170H360" />
        <circle cx="40" cy="170" r="2" />
        <circle cx="360" cy="170" r="2" />
      </g>
    </svg>
  );
}

export default function Home() {
  const { language, t } = useLanguage();
  const hi = language === "hi",
    text = copyFor(language).home;
  const links = [
    [
      "/history",
      History,
      t("history"),
      hi ? "सहेजी गई रिपोर्ट देखें।" : "Revisit saved reports.",
    ],
    [
      "/performance",
      Activity,
      t("performance"),
      hi ? "मॉडल के मूल्यांकन को समझें।" : "Explore the evaluation data.",
    ],
    [
      "/limitations",
      ShieldAlert,
      t("limitations"),
      hi ? "समझें कि मॉडल क्या नहीं कर सकता।" : "Review the model’s limits.",
    ],
  ] as const;
  return (
    <div className="ni-home">
      <section className="ni-hero">
        <div className="ni-copy">
          <p className="ni-label">
            <ScanLine size={17} /> {hi ? "एमआरआई शोध" : "MRI research"} · v3.2
          </p>
          <h1>
            {hi ? "ब्रेन MRI का" : "Brain MRI"}{" "}
            <span>{hi ? "विश्लेषण" : "analysis"}</span>
          </h1>
          <p>
            {hi
              ? "एक 2D स्लाइस पर मॉडल का वर्गीकरण, उसका विश्वास स्तर और ध्यान का नक्शा देखें।"
              : "Explore how the model classifies a single 2D slice. Review its confidence, attention map and predicted outline when available."}
          </p>
          <div className="ni-actions">
            <Link href="/analyse">
              {t("analyze")}
              <ArrowRight size={17} />
            </Link>
            <Link href="/methodology">
              <BookOpen size={16} />
              {t("methodology")}
            </Link>
          </div>
        </div>
        <BrainStudy />
      </section>
      <AcademicDisclaimer />
      <h2>{hi ? "शोध के साधन" : "Research tools"}</h2>
      <div className="ni-cards">
        {links.map(([href, Icon, title, detail]) => (
          <Link key={href} href={href}>
            <span>
              <Icon size={21} />
            </span>
            <ArrowUpRight size={17} />
            <h3>{title}</h3>
            <p>{detail}</p>
          </Link>
        ))}
      </div>
      <section className="ni-details">
        <h2>{hi ? "विश्लेषण की प्रक्रिया" : "How analysis works"}</h2>
        <ol>
          {text.journey.map(([title, detail], i) => (
            <li key={title}>
              <b>0{i + 1}</b>
              <h3>{title}</h3>
              <p>{detail}</p>
            </li>
          ))}
        </ol>
        {[
          [text.modelStatus, text.modelDetail],
          [text.cannotTitle, text.cannot.join(" ")],
          [text.responsibleTitle, text.responsibleDetail],
        ].map(([label, info], i) => (
          <details key={label}>
            <summary>{label}</summary>
            <p>{info}</p>
            {i === 0 && <p>{text.evidenceDetail}</p>}
          </details>
        ))}
      </section>
    </div>
  );
}
