"use client";

import { useActionState, useState } from "react";
import { formatPrice } from "@/lib/format/currency";
import { customerCancelOrder } from "@/lib/order/after-sales-actions";

/** Cancel order, offered until dispatch. A second step states the refund and where it goes before anything changes. */
export function CancelOrderForm({ number, amount, destination }: { number: string; amount: string; destination: string }) {
  const [state, action, pending] = useActionState(customerCancelOrder, {});
  const [open, setOpen] = useState(false);
  if (!open) return <button type="button" className="sf-button sf-button--outline sf-button--small" onClick={() => setOpen(true)}>Cancel order</button>;
  return <form action={action} className="sf-after-sales-form" aria-labelledby="sf-cancel-title">
    <input type="hidden" name="number" value={number} />
    <h2 id="sf-cancel-title">Cancel this order?</h2>
    <p>We&apos;ll refund <strong>{formatPrice(amount)}</strong>, including any delivery fee, {destination.charAt(0).toLowerCase() + destination.slice(1)}.
      Card, UPI and net banking refunds usually reach you in 5–7 working days.</p>
    <label>Reason <span className="sf-muted">(optional)</span>
      <input name="reason" maxLength={250} placeholder="For example: ordered the wrong size" /></label>
    {state.error && <p className="sf-form-error" role="alert">{state.error}</p>}
    <div className="sf-form-actions">
      <button className="sf-button" disabled={pending}>{pending ? "Cancelling…" : "Yes, cancel order"}</button>
      <button type="button" className="sf-button sf-button--outline" onClick={() => setOpen(false)} disabled={pending}>Keep order</button>
    </div>
  </form>;
}
