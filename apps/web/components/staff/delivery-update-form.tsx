"use client";

import { useActionState, useState } from "react";
import { staffUpdateDelivery } from "@/lib/staff/fulfilment-actions";

const choices: Record<string, [string, string][]> = {
  dispatched: [["in_transit", "In transit"], ["out_for_delivery", "Out for delivery"], ["delivered", "Delivered"], ["delivery_failed", "Delivery failed"]],
  in_transit: [["out_for_delivery", "Out for delivery"], ["delivered", "Delivered"], ["delivery_failed", "Delivery failed"]],
  out_for_delivery: [["delivered", "Delivered"], ["delivery_failed", "Delivery failed"], ["in_transit", "Back in transit"]],
  delivery_failed: [["in_transit", "Reattempt delivery"], ["returned_to_palace", "Return to Palace (restock and full refund)"]],
};

/** The next delivery status, as the carrier reports it. A failed delivery needs the reason the customer will see. */
export function DeliveryUpdateForm({ number, status }: { number: string; status: string }) {
  const [state, action, pending] = useActionState(staffUpdateDelivery, {});
  const options = choices[status] ?? [];
  const [next, setNext] = useState(options[0]?.[0] ?? "");
  if (options.length === 0) return null;
  return <form action={action} className="palace-editor">
    <h3>Delivery update</h3>
    <input type="hidden" name="number" value={number} />
    <label>New status<select name="status" value={next} onChange={(e) => setNext(e.target.value)}>
      {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    {next === "delivery_failed" && <label>Reason the customer sees<input name="customerDetail" required minLength={3} maxLength={200}
      placeholder="For example: nobody was available at the address" /></label>}
    <label>Staff note <small>(optional)</small><input name="note" maxLength={250} /></label>
    {next === "returned_to_palace" && <small>The items go back into stock, a credit note is issued and the full amount is refunded to the original payment method.</small>}
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : "Save update"}</button>
  </form>;
}
