"use client";

import { useActionState, useEffect, useRef } from "react";
import { FormError } from "@/components/workspace/form";
import { toast } from "@/components/workspace/toast";
import { staffAddOrderNote } from "@/lib/staff/order-actions";

/** Adds a private staff note to the order. Customers never see notes. */
export function OrderNoteForm({ number }: { number: string }) {
  const [state, action, pending] = useActionState(staffAddOrderNote, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.saved) { toast(state.saved); form.current?.reset(); } }, [state]);
  return <form ref={form} action={action} className="ws-inline-form">
    <FormError error={state.error} />
    <input type="hidden" name="number" value={number} />
    <label className="ws-visually-hidden" htmlFor="order-note">Note</label>
    <textarea id="order-note" name="body" required maxLength={1000} rows={2} placeholder="For example: customer called, wants gift wrapping" />
    <div className="ws-actions"><button className="ws-btn ws-btn--small" disabled={pending}>{pending ? "Saving…" : "Add note"}</button></div>
  </form>;
}
