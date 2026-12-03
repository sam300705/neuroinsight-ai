import {
  Activity,
  BookOpen,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  FileSearch,
  FlaskConical,
  History,
  Languages,
  LayoutGrid,
  Menu,
  ScanLine,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useLanguage } from "@/contexts/LanguageContext";

const work = [
  { href: "/", key: "home", icon: LayoutGrid },
  { href: "/analyse", key: "analyze", icon: ScanLine },
  { href: "/results", key: "results", icon: Activity },
  { href: "/history", key: "history", icon: History },
] as const;

const research = [
  { href: "/methodology", key: "methodology", icon: FlaskConical },
  { href: "/performance", key: "performance", icon: BookOpen },
  { href: "/evidence", key: "evidence", icon: FileSearch },
  { href: "/limitations", key: "limitations", icon: TriangleAlert },
  { href: "/responsible-use", key: "responsible", icon: ShieldCheck },
  { href: "/verify", key: "verify", icon: ClipboardCheck },
  { href: "/about", key: "about", icon: CircleHelp },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const { language, setLanguage, t } = useLanguage();
  const hindi = language === "hi";
  const workspace = hindi ? "शोध कार्यस्थल" : "Research workspace";
  const active = [...work, ...research].find(item => item.href === location);

  const brand = (
    <Link href="/" className="workspace-brand" onClick={() => setOpen(false)}>
      <span className="workspace-mark">
        <img
          src="/assets/icons8-line-awesome-brain.svg"
          width={21}
          height={21}
          alt=""
        />
      </span>
      <span>
        <strong>NeuroInsight AI</strong>
        <small>{workspace}</small>
      </span>
    </Link>
  );

  const navigation = (
    <nav className="workspace-nav" aria-label={t("navigation")}>
      {[
        { title: hindi ? "कार्यस्थल" : "Workspace", items: work },
        { title: hindi ? "शोध" : "Research", items: research },
      ].map(group => (
        <div className="workspace-nav-group" key={group.title}>
          <p>{group.title}</p>
          {group.items.map(({ href, key, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="workspace-nav-link"
              aria-current={location === href ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{t(key)}</span>
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="workspace-shell">
      <a href="#main-content" className="workspace-skip">
        {t("skip")}
      </a>
      <aside className="workspace-sidebar">
        {brand}
        {navigation}
        <div className="workspace-sidebar-footer">
          <span className="workspace-status-dot" aria-hidden="true" />
          <span>{hindi ? "शैक्षणिक शोध" : "Academic research"}</span>
          <small>v3.2</small>
        </div>
      </aside>
      <div className="workspace-body">
        <header className="workspace-topbar">
          <div className="workspace-mobile-brand">{brand}</div>
          <div className="workspace-breadcrumb">
            <span>{workspace}</span>
            <ChevronRight size={14} aria-hidden="true" />
            <strong>
              {active
                ? t(active.key)
                : hindi
                  ? "पृष्ठ नहीं मिला"
                  : "Page not found"}
            </strong>
          </div>
          <div className="workspace-topbar-actions">
            <Button
              variant="outline"
              size="sm"
              aria-label={t("switchLanguage")}
              onClick={() => setLanguage(hindi ? "en" : "hi")}
            >
              <Languages aria-hidden="true" />
              <span lang={hindi ? "en" : "hi"}>{t("language")}</span>
            </Button>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  className="workspace-menu-trigger"
                  variant="outline"
                  size="icon"
                  aria-label={t("toggleNavigation")}
                >
                  <Menu aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="workspace-menu">
                <SheetTitle className="sr-only">{t("navigation")}</SheetTitle>
                <SheetDescription className="sr-only">
                  {workspace}
                </SheetDescription>
                {brand}
                {navigation}
              </SheetContent>
            </Sheet>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="workspace-main">
          {children}
        </main>
        <footer className="workspace-footer">
          <span>{t("academic")}</span>
          <Link href="/responsible-use">{t("responsible")}</Link>
        </footer>
      </div>
    </div>
  );
}
