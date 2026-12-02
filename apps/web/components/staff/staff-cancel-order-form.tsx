"use client";

import { useActionState } from "react";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { Field, FormError } from "@/components/workspace/form";
import { staffCancelOrder } from "@/lib/staff/fulfilment-actions";

/** Cancel before dispatch (orders.cancel): stock goes back and the full amount is refunded, with a reason the customer sees. */
export function StaffCancelOrderForm({ number, amount, destination }: { number: string; amount: string; destination: string }) {
  const [state, action, pending] = useActionState(staffCancelOrder, {});
  return <form action={action} className="ws-inline-form">
    <FormError error={state.error} />
    <input type="hidden" name="number" value={number} />
    <Field label="Reason the customer sees" required><input name="reason" required minLength={3} maxLength={250} placeholder="For example: customer asked by phone" /></Field>
    <div className="ws-actions"><ConfirmSubmit variant="danger" label="Cancel order" pending={pending} pendingLabel="Cancelling…" title={`Cancel ${number}?`}
      confirmLabel="Cancel and refund" message={`The stock goes back and ₹${amount} is refunded by ${destination}. A cancelled order can't be reopened.`} /></div>
  </form>;
}
