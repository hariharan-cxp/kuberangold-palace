import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

/** A white panel with an optional title row; next marks the highlighted next-step card on workflow records. */
export function Card({ title, count, description, actions, children, flush, next, id, className }: {
  title?: ReactNode; count?: number; description?: ReactNode; actions?: ReactNode; children: ReactNode; flush?: boolean; next?: boolean; id?: string; className?: string;
}) {
  const headingId = id ? id + "-title" : undefined;
  return <section className={"ws-card" + (flush ? " ws-card--flush" : "") + (next ? " ws-card--next" : "") + (className ? " " + className : "")} aria-labelledby={headingId} id={id}>
    {title && <div className="ws-card-head">
      <h2 id={headingId}>{next && <ArrowRight aria-hidden />}{title}{count !== undefined && <small>{count}</small>}</h2>
      {actions && <div className="ws-row">{actions}</div>}
      {description && <p>{description}</p>}
    </div>}
    <div className="ws-card-body">{children}</div>
  </section>;
}

/** View pages: main column (2/3) and side column (1/3) on a laptop; one column, side first, on smaller screens. */
export function DetailLayout({ main, side }: { main: ReactNode; side?: ReactNode }) {
  return <div className="ws-detail"><div className="ws-detail-main">{main}</div>{side && <aside className="ws-detail-side">{side}</aside>}</div>;
}

export type Fact = [label: ReactNode, value: ReactNode, note?: ReactNode] | false | "" | 0 | null | undefined;

/** Label and value pairs. Facts are shown as text, never as disabled inputs. */
export function DescriptionList({ items, single }: { items: Fact[]; single?: boolean }) {
  return <dl className={"ws-dl" + (single ? " ws-dl--single" : "")}>
    {items.filter((item): item is [ReactNode, ReactNode, ReactNode?] => !!item).map(([label, value, note], index) =>
      <div key={index}><dt>{label}</dt><dd>{value ?? "—"}{note && <small>{note}</small>}</dd></div>)}
  </dl>;
}

export function Timeline({ items, empty = "Nothing recorded yet." }: { items: { title: ReactNode; detail?: ReactNode; meta: ReactNode }[]; empty?: string }) {
  if (items.length === 0) return <p className="ws-muted">{empty}</p>;
  return <ol className="ws-timeline">
    {items.map((item, index) => <li key={index}><strong>{item.title}</strong>{item.detail && <span>{item.detail}</span>}<span>{item.meta}</span></li>)}
  </ol>;
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="ws-note">{children}</p>;
}
