"use client";

import { useActionState } from "react";
import { staffCancelOrder } from "@/lib/staff/fulfilment-actions";

/** Cancel before dispatch (orders.cancel): same effect as the customer's cancel, with a reason the customer sees. */
export function StaffCancelOrderForm({ number, amount, destination }: { number: string; amount: string; destination: string }) {
  const [state, action, pending] = useActionState(staffCancelOrder, {});
  return <form action={action} className="palace-editor">
    <h3>Cancel order</h3>
    <input type="hidden" name="number" value={number} />
    <label>Reason (the customer sees this)<input name="reason" required minLength={3} maxLength={250} placeholder="For example: customer asked by phone" /></label>
    <small>The stock goes back and ₹{amount} is refunded by {destination}.</small>
    {state.error && <p role="alert">{state.error}</p>}
    <button className="palace-secondary" disabled={pending}>{pending ? "Cancelling…" : "Cancel order and refund"}</button>
  </form>;
}
