import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

/** The top of every workspace page: optional back link, title, count or status badge, one-line description and the actions. */
export function PageHeader({ title, count, badge, meta, back, actions }: {
  title: ReactNode; count?: number; badge?: ReactNode; meta?: ReactNode; back?: { href: string; label: string }; actions?: ReactNode;
}) {
  return <header className="ws-page-header">
    <div>
      {back && <Link className="ws-back" href={back.href}><ChevronLeft aria-hidden />{back.label}</Link>}
      <div className="ws-page-title">
        <h1>{title}</h1>
        {count !== undefined && <span className="ws-page-count" aria-label={count + " in total"}>{count}</span>}
        {badge}
      </div>
      {meta && <p className="ws-page-meta">{meta}</p>}
    </div>
    {actions && <div className="ws-page-actions">{actions}</div>}
  </header>;
}
