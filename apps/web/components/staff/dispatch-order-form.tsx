"use client";

import { useActionState } from "react";
import { Field, FormError, Row } from "@/components/workspace/form";
import { staffDispatchOrder } from "@/lib/staff/fulfilment-actions";

/** Dispatch: the carrier, tracking (AWB) number, tracking link and expected date the customer will see. Issues the tax invoice. */
export function DispatchOrderForm({ number, today, latest }: { number: string; today: string; latest: string }) {
  const [state, action, pending] = useActionState(staffDispatchOrder, {});
  return <form action={action} className="ws-inline-form">
    <FormError error={state.error} />
    <input type="hidden" name="number" value={number} />
    <Row>
      <Field label="Carrier" required><input name="carrier" required minLength={2} maxLength={60} placeholder="For example: Blue Dart" /></Field>
      <Field label="Tracking (AWB) number" required><input name="trackingNumber" required minLength={4} maxLength={40} autoComplete="off" spellCheck={false} /></Field>
    </Row>
    <Row>
      <Field label="Tracking link" optional hint="Must start with https://"><input name="trackingUrl" type="url" pattern="https://.*" maxLength={300} placeholder="https://" /></Field>
      <Field label="Expected delivery" required><input name="expectedBy" type="date" required min={today} max={latest} /></Field>
    </Row>
    <Field label="Staff note" optional hint="Not shown to the customer."><input name="note" maxLength={250} /></Field>
    <p className="ws-note">Dispatching issues the tax invoice with the seller details in Settings.</p>
    <div className="ws-actions"><button className="ws-btn ws-btn--primary" disabled={pending}>{pending ? "Dispatching…" : "Dispatch order"}</button></div>
  </form>;
}
