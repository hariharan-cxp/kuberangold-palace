"use client";

import { useActionState } from "react";
import { staffReleaseOrder } from "@/lib/staff/order-actions";

export function ReleaseOrderForm({ number }: { number: string }) {
  const [state, action, pending] = useActionState(staffReleaseOrder, {});
  return <form action={action} className="palace-editor">
    <input type="hidden" name="number" value={number} />
    <label>Note for packing (optional)<input name="note" maxLength={250} placeholder="For example: gift wrap requested" />
      <small>Staff only. The customer sees &ldquo;Being packed&rdquo;.</small></label>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Releasing…" : "Release for packing"}</button>
  </form>;
}
