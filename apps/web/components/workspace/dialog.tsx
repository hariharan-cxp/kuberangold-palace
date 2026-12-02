"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** A modal dialog on the native <dialog> element: focus moves inside, Escape closes, and the page behind is inert. */
export function Dialog({ open, onClose, title, children, actions, labelledBy }: {
  open: boolean; onClose: () => void; title: string; children?: ReactNode; actions: ReactNode; labelledBy?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  const id = labelledBy ?? "ws-dialog-" + title.replace(/\W+/g, "-").toLowerCase();
  return <dialog ref={ref} className="ws-dialog" aria-labelledby={id} onClose={onClose} onCancel={onClose}>
    <div className="ws-dialog-body"><h2 id={id}>{title}</h2>{children}</div>
    <div className="ws-dialog-actions">{actions}</div>
  </dialog>;
}

/**
 * A submit button that first asks for confirmation. Place it inside any form: it checks the form is valid, explains what will
 * happen, and submits only after the confirm button is pressed. Used for every action that can't simply be undone.
 */
export function ConfirmSubmit({ label, title, message, confirmLabel, tone = "danger", pending, pendingLabel, variant, icon, children, name, value }: {
  label: ReactNode; title: string; message: ReactNode; confirmLabel: string; tone?: "danger" | "primary"; pending?: boolean; pendingLabel?: string;
  variant?: "primary" | "danger" | "secondary"; icon?: ReactNode; children?: ReactNode; name?: string; value?: string;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // Enter in a field would submit without the confirmation, so it does nothing in these forms.
    const form = button.current?.form;
    const block = (event: KeyboardEvent) => {
      if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
    };
    form?.addEventListener("keydown", block);
    return () => form?.removeEventListener("keydown", block);
  }, []);
  const className = "ws-btn" + (variant === "primary" ? " ws-btn--primary" : variant === "danger" ? " ws-btn--danger" : "");
  return <>
    <button ref={button} type="button" className={className} disabled={pending} onClick={() => {
      const form = button.current?.form;
      if (form && !form.reportValidity()) return;
      setOpen(true);
    }}>{icon}{pending ? pendingLabel ?? "Saving…" : label}</button>
    <Dialog open={open} onClose={() => setOpen(false)} title={title} actions={<>
      <button type="button" className="ws-btn" onClick={() => setOpen(false)}>Go back</button>
      <button type="button" className={"ws-btn " + (tone === "danger" ? "ws-btn--danger" : "ws-btn--primary")} onClick={() => {
        setOpen(false);
        const form = button.current?.form;
        if (!form) return;
        // The button's own value (for example bulk=archived) is added only for this submission.
        const input = name ? Object.assign(document.createElement("input"), { type: "hidden", name, value: value ?? "" }) : null;
        if (input) form.appendChild(input);
        form.requestSubmit();
        input?.remove();
      }}>{confirmLabel}</button>
    </>}>
      <p>{message}</p>{children}
    </Dialog>
  </>;
}
