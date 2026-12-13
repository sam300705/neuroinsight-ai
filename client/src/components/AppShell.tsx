import {
  BrainCircuit,
  Languages,
  Menu,
  X,
  LayoutDashboard,
  ScanLine,
  ChartColumn,
  History,
  BookOpen,
  Activity,
  ShieldAlert,
  ShieldCheck,
  Info,
  GraduationCap,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import "./workspace.css";

const groups = [
  [
    ["/", "home", LayoutDashboard],
    ["/analyse", "analyze", ScanLine],
    ["/results", "results", ChartColumn],
    ["/history", "history", History],
  ],
  [
    ["/methodology", "methodology", BookOpen],
    ["/performance", "performance", Activity],
    ["/limitations", "limitations", ShieldAlert],
    ["/responsible-use", "responsible", ShieldCheck],
    ["/about", "about", Info],
  ],
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const { language, setLanguage, t } = useLanguage();
  const hi = language === "hi";
  const active = groups.flat().find(([href]) => location === href);
  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location]);
  return (
    <div
      className="ni"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <a href="#main-content" className="ni-skip">
        {t("skip")}
      </a>
      <header className="ni-bar">
        <Link href="/" onClick={() => setOpen(false)} className="ni-logo">
          <span>
            <BrainCircuit size={23} />
          </span>
          NeuroInsight <b>AI</b>
        </Link>
        <div className="ni-tools">
          <span>
            <GraduationCap size={18} />
            {hi ? "केवल शोध के लिए" : "Research use only"}
          </span>
          <button
            onClick={() => setLanguage(hi ? "en" : "hi")}
            aria-label={t("switchLanguage")}
          >
            <Languages size={17} />
            {t("language")}
          </button>
          <button
            ref={toggle}
            className="ni-menu"
            aria-expanded={open}
            aria-controls="workspace-nav"
            aria-label={t("toggleNavigation")}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <div className="ni-frame">
        <aside
          id="workspace-nav"
          className={open ? "ni-side is-open" : "ni-side"}
        >
          <nav aria-label={t("navigation")}>
            {groups.map((group, i) => (
              <div key={i}>
                <p className="ni-label">
                  {(hi ? ["कार्यक्षेत्र", "शोध"] : ["Workspace", "Research"])[i]}
                </p>
                {group.map(([href, key, Icon]) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOpen(false)}
                    aria-current={location === href ? "page" : undefined}
                  >
                    <Icon size={18} aria-hidden="true" />
                    {t(key)}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
          <p className="ni-note">
            <GraduationCap size={20} />
            {t("academic")}
          </p>
        </aside>
        <main id="main-content" tabIndex={-1} onClick={() => setOpen(false)}>
          {location !== "/" && active && (
            <p className="ni-label ni-crumb">{t(active[1])}</p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
