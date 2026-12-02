"use client";

import { useActionState, useState } from "react";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { Choice, Field, FormError } from "@/components/workspace/form";
import { staffUpdateDelivery } from "@/lib/staff/fulfilment-actions";

const choices: Record<string, [string, string][]> = {
  dispatched: [["in_transit", "In transit"], ["out_for_delivery", "Out for delivery"], ["delivered", "Delivered"], ["delivery_failed", "Delivery failed"]],
  in_transit: [["out_for_delivery", "Out for delivery"], ["delivered", "Delivered"], ["delivery_failed", "Delivery failed"]],
  out_for_delivery: [["delivered", "Delivered"], ["delivery_failed", "Delivery failed"], ["in_transit", "Back in transit"]],
  delivery_failed: [["in_transit", "Reattempt delivery"], ["returned_to_palace", "Returned to Palace"]],
};

/** The next delivery status, as the carrier reports it. A failed delivery needs the reason the customer will see. */
export function DeliveryUpdateForm({ number, status }: { number: string; status: string }) {
  const [state, action, pending] = useActionState(staffUpdateDelivery, {});
  const options = choices[status] ?? [];
  const [next, setNext] = useState(options[0]?.[0] ?? "");
  if (options.length === 0) return null;
  return <form action={action} className="ws-inline-form">
    <FormError error={state.error} />
    <input type="hidden" name="number" value={number} />
    <fieldset className="ws-field" style={{ border: 0, padding: 0, margin: 0 }}>
      <legend className="ws-label">New status<span className="ws-required" aria-hidden>*</span></legend>
      <div className="ws-choices ws-choices--grid">{options.map(([value, label]) =>
        <Choice key={value} type="radio" name="status" value={value} checked={next === value} onChange={() => setNext(value)}>{label}</Choice>)}</div>
    </fieldset>
    {next === "delivery_failed" && <Field label="Reason the customer sees" required><input name="customerDetail" required minLength={3} maxLength={200}
      placeholder="For example: nobody was available at the address" /></Field>}
    <Field label="Staff note" optional><input name="note" maxLength={250} /></Field>
    <div className="ws-actions">{next === "returned_to_palace"
      ? <ConfirmSubmit variant="danger" label="Save: returned to Palace" pending={pending} title="Mark returned to Palace?" confirmLabel="Return, restock and refund"
        message="The items go back into stock, a credit note is issued and the full amount is refunded to the original payment method. This can't be undone." />
      : <button className="ws-btn ws-btn--primary" disabled={pending}>{pending ? "Saving…" : "Save update"}</button>}</div>
  </form>;
}
