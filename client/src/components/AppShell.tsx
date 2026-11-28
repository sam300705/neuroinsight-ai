import {
  BrainCircuit,
  Languages,
  Menu,
  Search,
  ShieldCheck,
  SunMoon,
  X,
} from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAnalysis } from "@/contexts/AnalysisContext";

import { useTheme } from "next-themes";

const WorkspaceCommands = lazy(() => import("./WorkspaceCommands"));

const referenceLinks = [
  { href: "/methodology", key: "methodology" },
  { href: "/performance", key: "performance" },
  { href: "/limitations", key: "limitations" },
  { href: "/responsible-use", key: "responsible" },
  { href: "/about", key: "about" },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const [offline, setOffline] = useState(() => !navigator.onLine);
  const [commandsOpen, setCommandsOpen] = useState(false);
  const commandsTrigger = useRef<HTMLButtonElement>(null);
  const { theme, setTheme } = useTheme();
  const menuToggle = useRef<HTMLButtonElement>(null);
  const { current } = useAnalysis();
  const { language, setLanguage, t } = useLanguage();
  const hindi = language === "hi";
  const commandLabel = hindi ? "पृष्ठ खोजें" : "Find a page";
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setCommandsOpen(value => !value);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  useEffect(() => {
    function updateConnection() {
      setOffline(!navigator.onLine);
    }
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, []);

  const nav = [
    { href: "/", key: "home" },
    { href: "/analyse", key: "analyze" },
    ...(current || location === "/results"
      ? [{ href: "/results", key: "results" } as const]
      : []),
    { href: "/history", key: "history" },
  ] as const;

  return (
    <div className="workspace-shell">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-b-lg bg-primary px-4 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-0"
      >
        {t("skip")}
      </a>
      <header
        className="sticky top-0 z-40 pt-3 lg:pt-7"
        onKeyDown={event => {
          if (event.key === "Escape" && open) {
            setOpen(false);
            menuToggle.current?.focus();
          }
        }}
      >
        <div className="workspace-wrap workspace-glass relative flex min-h-14 items-center justify-between gap-3 px-3 sm:px-6 lg:px-6">
          <Link
            href="/"
            aria-label="NeuroInsight AI"
            className="flex min-w-0 items-center gap-2 rounded-lg font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--workspace-accent)]"
            onClick={() => setOpen(false)}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
              <BrainCircuit className="size-5" aria-hidden="true" />
            </span>
            <span className="truncate">
              NeuroInsight{" "}
              <span className="text-[var(--workspace-accent)]">AI</span>
            </span>
          </Link>
          <nav
            id="workspace-nav"
            aria-label={t("navigation")}
            className={`${open ? "workspace-mobile-menu flex" : "hidden"} absolute inset-x-0 top-full flex-col gap-1 border-b border-border bg-card p-4 shadow-sm lg:static lg:flex lg:flex-row lg:items-center lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}
          >
            {nav.map(item => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={location === item.href ? "page" : undefined}
                className="workspace-nav-link rounded-lg px-3 py-2 text-sm font-semibold text-[var(--workspace-muted)] hover:bg-[var(--workspace-soft)]"
              >
                {t(item.key)}
              </Link>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              ref={commandsTrigger}
              type="button"
              aria-label={commandLabel}
              aria-keyshortcuts="Control+k Meta+k"
              className="grid size-9 place-items-center rounded-lg border hover:bg-accent"
              onClick={() => setCommandsOpen(true)}
            >
              <Search className="size-4" aria-hidden="true" />
            </button>
            <label className="relative grid size-9 place-items-center rounded-lg border hover:bg-accent focus-within:ring-2 focus-within:ring-ring">
              <SunMoon className="size-4" aria-hidden="true" />
              <select
                aria-label={hindi ? "रंग थीम" : "Colour theme"}
                className="absolute inset-0 w-full cursor-pointer opacity-0"
                value={theme ?? "system"}
                onChange={event => setTheme(event.target.value)}
              >
                <option value="system">{hindi ? "सिस्टम" : "System"}</option>
                <option value="dark">{hindi ? "गहरा" : "Dark"}</option>
                <option value="light">{hindi ? "हल्का" : "Light"}</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => setLanguage(language === "en" ? "hi" : "en")}
              aria-label={t("switchLanguage")}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm font-semibold text-foreground hover:bg-[var(--workspace-soft)] focus-visible:outline-2 focus-visible:outline-[var(--workspace-accent)]"
            >
              <Languages
                className="hidden size-4 sm:block"
                aria-hidden="true"
              />
              {t("language")}
            </button>
            <button
              type="button"
              ref={menuToggle}
              onClick={() => setOpen(value => !value)}
              aria-expanded={open}
              aria-controls="workspace-nav"
              aria-label={t("toggleNavigation")}
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-border text-foreground focus-visible:outline-2 focus-visible:outline-[var(--workspace-accent)] lg:hidden"
            >
              {open ? (
                <X className="size-4" aria-hidden="true" />
              ) : (
                <Menu className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className="workspace-wrap py-5 focus:outline-none lg:py-8"
      >
        {offline && (
          <p
            role="status"
            className="workspace-panel mb-4 border-review-border bg-review px-4 py-3 text-sm text-review-foreground"
          >
            {hindi
              ? "इंटरनेट कनेक्शन उपलब्ध नहीं है।"
              : "You’re offline. Reconnect to use online features."}
          </p>
        )}
        <div className="workspace-reference">{children}</div>
      </main>
      {commandsOpen && (
        <Suspense fallback={null}>
          <WorkspaceCommands
            onClose={() => {
              setCommandsOpen(false);
              requestAnimationFrame(() => commandsTrigger.current?.focus());
            }}
          />
        </Suspense>
      )}
      <footer className="workspace-wrap pb-8">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-border pt-5">
          <p className="flex items-center gap-2 text-xs leading-5 text-muted-foreground">
            <ShieldCheck
              className="size-4 shrink-0 text-[var(--workspace-accent)]"
              aria-hidden="true"
            />
            {t("academic")}
          </p>
          <nav
            aria-label={
              language === "hi" ? "शोध संदर्भ" : "Research references"
            }
            className="flex flex-wrap gap-x-4 gap-y-2"
          >
            {referenceLinks.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-sm text-xs font-semibold text-muted-foreground hover:text-[var(--workspace-accent)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--workspace-accent)]"
              >
                {t(item.key)}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
