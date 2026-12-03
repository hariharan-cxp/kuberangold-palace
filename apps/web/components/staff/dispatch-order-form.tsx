"use client";

import { useActionState } from "react";
import { StepDialog } from "@/components/staff/step-dialog";
import { Field, FormError } from "@/components/workspace/form";
import { staffDispatchOrder } from "@/lib/staff/fulfilment-actions";

/** Dispatch: the carrier, tracking (AWB) number, tracking link and expected date the customer will see. Issues the tax invoice. */
export function DispatchOrderForm({ number, today, latest }: { number: string; today: string; latest: string }) {
  const [state, action, pending] = useActionState(staffDispatchOrder, {});
  return <StepDialog label="Dispatch order" title="Dispatch the order" formId="ws-dispatch" submitLabel="Dispatch" pending={pending}>
    <form id="ws-dispatch" action={action} className="ws-stack">
      <FormError error={state.error} />
      <input type="hidden" name="number" value={number} />
      <Field label="Carrier" required><input name="carrier" required minLength={2} maxLength={60} placeholder="For example: Blue Dart" /></Field>
      <Field label="Tracking (AWB) number" required><input name="trackingNumber" required minLength={4} maxLength={40} autoComplete="off" spellCheck={false} /></Field>
      <Field label="Tracking link" optional hint="Must start with https://"><input name="trackingUrl" type="url" pattern="https://.*" maxLength={300} placeholder="https://" /></Field>
      <Field label="Expected delivery" required><input name="expectedBy" type="date" required min={today} max={latest} /></Field>
      <Field label="Staff note" optional hint="Not shown to the customer."><input name="note" maxLength={250} /></Field>
      <p className="ws-note" style={{ margin: 0 }}>Dispatching issues the tax invoice with the seller details in Settings.</p>
    </form>
  </StepDialog>;
}
