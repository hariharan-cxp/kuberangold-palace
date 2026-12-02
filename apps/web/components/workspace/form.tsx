"use client";

import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Dialog } from "@/components/workspace/dialog";

/** A titled card of related fields. Forms are one column of sections (Baymard: single-column forms are misread least). */
export function Section({ title, description, children, as = "section" }: { title: string; description?: ReactNode; children: ReactNode; as?: "section" | "fieldset" }) {
  if (as === "fieldset") return <fieldset className="ws-section">
    <div className="ws-section-head"><legend>{title}</legend>{description && <p>{description}</p>}</div>
    <div className="ws-section-body">{children}</div>
  </fieldset>;
  return <section className="ws-section">
    <div className="ws-section-head"><h2>{title}</h2>{description && <p>{description}</p>}</div>
    <div className="ws-section-body">{children}</div>
  </section>;
}

/** A label above its control, with an optional hint below. Required fields carry a red asterisk; the form legend explains it once. */
export function Field({ label, hint, required, optional, children }: { label: ReactNode; hint?: ReactNode; required?: boolean; optional?: boolean; children: ReactNode }) {
  return <label className="ws-field">
    <span className="ws-label">{label}{required && <span className="ws-required" aria-hidden>*</span>}{optional && <span className="ws-optional">Optional</span>}</span>
    {children}
    {hint && <span className="ws-hint">{hint}</span>}
  </label>;
}

export function Row({ children }: { children: ReactNode }) {
  return <div className="ws-field-row">{children}</div>;
}

export function Choice({ children, hint, ...input }: { children: ReactNode; hint?: ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="ws-choice"><input {...input} /><span>{children}{hint && <small>{hint}</small>}</span></label>;
}

/** The error the server returned, at the top of the form; it takes focus so screen-reader and keyboard users hear it. */
export function FormError({ error }: { error?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (error) { ref.current?.focus(); ref.current?.scrollIntoView({ block: "center", behavior: "smooth" }); } }, [error]);
  if (!error) return null;
  return <div ref={ref} className="ws-alert" data-tone="critical" role="alert" tabIndex={-1}><CircleAlert aria-hidden /><p>{error}</p></div>;
}

export const RequiredLegend = () => <p className="ws-form-legend">Fields marked <span className="ws-required">*</span> are required.</p>;

/**
 * The sticky Cancel and Save bar at the bottom of every form. While there are unsaved changes, Cancel and closing the tab
 * ask before leaving.
 */
export function FormActions({ cancelHref, submitLabel, pendingLabel = "Saving…", pending, note, submit }: {
  cancelHref: string; submitLabel: string; pendingLabel?: string; pending?: boolean; note?: ReactNode; submit?: ReactNode;
}) {
  const router = useRouter();
  const bar = useRef<HTMLDivElement>(null);
  const dirty = useRef(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    const form = bar.current?.closest("form");
    if (!form) return;
    const mark = () => { dirty.current = true; };
    const clear = () => { dirty.current = false; };
    const leave = (event: BeforeUnloadEvent) => { if (dirty.current) event.preventDefault(); };
    form.addEventListener("input", mark);
    form.addEventListener("submit", clear);
    window.addEventListener("beforeunload", leave);
    return () => { form.removeEventListener("input", mark); form.removeEventListener("submit", clear); window.removeEventListener("beforeunload", leave); };
  }, []);
  return <div ref={bar} className="ws-form-actions">
    {note && <span className="ws-form-actions-note">{note}</span>}
    <button type="button" className="ws-btn" onClick={() => dirty.current ? setConfirm(true) : router.push(cancelHref)}>Cancel</button>
    {submit ?? <button type="submit" className="ws-btn ws-btn--primary" disabled={pending}>{pending ? pendingLabel : submitLabel}</button>}
    <Dialog open={confirm} onClose={() => setConfirm(false)} title="Discard your changes?" actions={<>
      <button type="button" className="ws-btn" onClick={() => setConfirm(false)}>Keep editing</button>
      <button type="button" className="ws-btn ws-btn--danger" onClick={() => { dirty.current = false; router.push(cancelHref); }}>Discard changes</button>
    </>}><p>What you&apos;ve entered on this page hasn&apos;t been saved.</p></Dialog>
  </div>;
}
