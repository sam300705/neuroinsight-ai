import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ResearchPage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("research-page", className)}>{children}</div>;
}

export function PageIntro({
  title,
  description,
  eyebrow,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="research-page-intro">
      <div className="min-w-0">
        {eyebrow && <p className="research-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && (
          <p className="research-page-description">{description}</p>
        )}
      </div>
      {actions && <div className="research-page-actions">{actions}</div>}
    </header>
  );
}
