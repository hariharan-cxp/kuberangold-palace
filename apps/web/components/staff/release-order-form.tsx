"use client";

import { useActionState } from "react";
import { StepDialog } from "@/components/staff/step-dialog";
import { Field, FormError } from "@/components/workspace/form";
import { staffReleaseOrder } from "@/lib/staff/order-actions";

/** Release for packing: hands a paid order to the store team, with an optional note for them. */
export function ReleaseOrderForm({ number }: { number: string }) {
  const [state, action, pending] = useActionState(staffReleaseOrder, {});
  return <StepDialog label="Release for packing" title="Release for packing?" formId="ws-release" submitLabel="Release" pending={pending}>
    <form id="ws-release" action={action} className="ws-stack">
      <p className="ws-muted" style={{ margin: 0 }}>The order goes to the packing queue. The customer sees “Being packed”.</p>
      <FormError error={state.error} />
      <input type="hidden" name="number" value={number} />
      <Field label="Note for packing" optional hint="Staff only."><input name="note" maxLength={250} placeholder="For example: gift wrap requested" /></Field>
    </form>
  </StepDialog>;
}
