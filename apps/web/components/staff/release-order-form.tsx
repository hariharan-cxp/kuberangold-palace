"use client";

import { useActionState } from "react";
import { Field, FormError } from "@/components/workspace/form";
import { staffReleaseOrder } from "@/lib/staff/order-actions";

/** Release for packing: hands a paid order to the store team. */
export function ReleaseOrderForm({ number }: { number: string }) {
  const [state, action, pending] = useActionState(staffReleaseOrder, {});
  return <form action={action} className="ws-inline-form">
    <FormError error={state.error} />
    <input type="hidden" name="number" value={number} />
    <Field label="Note for packing" optional hint="Staff only. The customer sees “Being packed”."><input name="note" maxLength={250} placeholder="For example: gift wrap requested" /></Field>
    <div className="ws-actions"><button className="ws-btn ws-btn--primary" disabled={pending}>{pending ? "Releasing…" : "Release for packing"}</button></div>
  </form>;
}
