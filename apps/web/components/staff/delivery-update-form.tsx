"use client";

import { useActionState, useState } from "react";
import { Dialog } from "@/components/workspace/dialog";
import { Field, FormError } from "@/components/workspace/form";
import { staffUpdateDelivery } from "@/lib/staff/fulfilment-actions";

type Step = { value: string; label: string; title: string; text: string; danger?: boolean };

const steps: Record<string, Step> = {
  in_transit: { value: "in_transit", label: "In transit", title: "Mark in transit?", text: "The customer sees that the parcel is on its way." },
  reattempt: { value: "in_transit", label: "Reattempt delivery", title: "Reattempt delivery?", text: "The parcel goes back in transit for another delivery attempt." },
  out_for_delivery: { value: "out_for_delivery", label: "Out for delivery", title: "Mark out for delivery?", text: "The customer sees that the parcel arrives today." },
  delivered: { value: "delivered", label: "Mark delivered", title: "Mark delivered?", text: "The customer's 7-day return window starts now." },
  delivery_failed: { value: "delivery_failed", label: "Delivery failed", title: "Delivery failed", text: "Tell the customer why. They see this reason on their order." },
  returned_to_palace: { value: "returned_to_palace", label: "Returned to Palace", title: "Mark returned to Palace?", danger: true,
    text: "The items go back into stock, a credit note is issued and the full amount is refunded to the original payment method. This can't be undone." },
};

/**
 * One stage at a time: dispatched → in transit → out for delivery → delivered. The first entry is the next stage and gets
 * the main button. A failed attempt can only happen when the parcel is out for delivery, and a failed delivery is either
 * reattempted or comes back to Palace, so those stages offer that one other way out.
 */
const next: Record<string, string[]> = {
  dispatched: ["in_transit"],
  in_transit: ["out_for_delivery"],
  out_for_delivery: ["delivered", "delivery_failed"],
  delivery_failed: ["reattempt", "returned_to_palace"],
};

/**
 * The next delivery status, as the carrier reports it: the usual next step as the main button, the others beside it.
 * Each opens a short dialog asking only what that step needs (a reason for a failed delivery, a confirmation for a return).
 */
export function DeliveryUpdateForm({ number, status }: { number: string; status: string }) {
  const [state, action, pending] = useActionState(staffUpdateDelivery, {});
  const [open, setOpen] = useState<Step | null>(null);
  const [reason, setReason] = useState("");
  const keys = next[status] ?? [];
  if (keys.length === 0) return null;
  const formId = "ws-delivery-update";
  return <div className="ws-stack">
    <div className="ws-delivery-steps">{keys.map((key, i) => {
      const step = steps[key];
      return <button key={key} type="button" onClick={() => { setReason(""); setOpen(step); }} disabled={pending}
        className={"ws-btn" + (i === 0 ? " ws-btn--primary" : "") + (step.danger ? " ws-btn--danger" : "")}>{step.label}</button>;
    })}</div>
    <Dialog open={!!open} onClose={() => setOpen(null)} title={open?.title ?? "Update delivery"}
      actions={<>
        <button type="button" className="ws-btn" onClick={() => setOpen(null)}>Cancel</button>
        <button form={formId} className={"ws-btn " + (open?.danger ? "ws-btn--danger" : "ws-btn--primary")} disabled={pending}>
          {pending ? "Saving…" : open?.danger ? "Return, restock and refund" : "Save"}</button>
      </>}>
      {open && <form id={formId} action={action} className="ws-stack">
        <p className="ws-muted" style={{ margin: 0 }}>{open.text}</p>
        <FormError error={state.error} />
        <input type="hidden" name="number" value={number} />
        <input type="hidden" name="status" value={open.value} />
        {open.value === "delivery_failed" && <>
          <div className="ws-reason-chips" role="group" aria-label="Common reasons">{failReasons.map((text) =>
            <button key={text} type="button" className="ws-chip-button" aria-pressed={reason === text} onClick={() => setReason(text)}>{text}</button>)}</div>
          <Field label="Reason the customer sees" required hint="Pick one above or write your own. Shown on the customer's order.">
            <input name="customerDetail" required minLength={3} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="For example: nobody was available at the address" /></Field>
        </>}
        <Field label="Staff note" optional hint="Not shown to the customer."><input name="note" maxLength={250} /></Field>
      </form>}
    </Dialog>
  </div>;
}

/** Common reasons a courier gives for a failed attempt, written for the customer. */
const failReasons = [
  "Nobody was available at the address",
  "The address was incomplete or couldn't be found",
  "The phone number couldn't be reached",
  "The parcel was refused at the door",
  "The premises were closed",
];
