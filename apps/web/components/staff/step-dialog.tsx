"use client";

import { useState, type ReactNode } from "react";
import { Dialog } from "@/components/workspace/dialog";

/**
 * The next fulfilment step as one main button that opens a dialog with only that step's fields. The fields live in a
 * form with id formId (rendered by the caller as children); the dialog's Save button submits it.
 */
export function StepDialog({ label, title, formId, submitLabel, pending, children }: {
  label: string; title: string; formId: string; submitLabel: string; pending: boolean; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return <>
    <div className="ws-delivery-steps"><button type="button" className="ws-btn ws-btn--primary" onClick={() => setOpen(true)} disabled={pending}>{label}</button></div>
    <Dialog open={open} onClose={() => setOpen(false)} title={title} actions={<>
      <button type="button" className="ws-btn" onClick={() => setOpen(false)}>Cancel</button>
      <button form={formId} className="ws-btn ws-btn--primary" disabled={pending}>{pending ? "Saving…" : submitLabel}</button>
    </>}>{children}</Dialog>
  </>;
}
