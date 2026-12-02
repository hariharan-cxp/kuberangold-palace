import Link from "next/link";
import { Inbox, Plus, SearchX } from "lucide-react";

/** Two kinds: nothing exists yet (with the create action), or nothing matches the filters (with Clear filters). */
export function EmptyState({ title, text, action, filtered, clearHref }: {
  title: string; text?: string; action?: { href: string; label: string }; filtered?: boolean; clearHref?: string;
}) {
  const Icon = filtered ? SearchX : Inbox;
  return <div className="ws-empty">
    <span className="ws-empty-icon"><Icon aria-hidden /></span>
    <h3>{title}</h3>
    {text && <p>{text}</p>}
    {filtered && clearHref ? <Link className="ws-btn" href={clearHref}>Clear filters</Link>
      : action && <Link className="ws-btn ws-btn--primary" href={action.href}><Plus aria-hidden />{action.label}</Link>}
  </div>;
}
