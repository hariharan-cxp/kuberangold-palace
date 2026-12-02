"use client";

import { useActionState } from "react";
import { staffDispatchOrder } from "@/lib/staff/fulfilment-actions";

/** Dispatch: the carrier, tracking (AWB) number, tracking link and expected date the customer will see. */
export function DispatchOrderForm({ number, today, latest }: { number: string; today: string; latest: string }) {
  const [state, action, pending] = useActionState(staffDispatchOrder, {});
  return <form action={action} className="palace-editor">
    <h3>Dispatch</h3>
    <input type="hidden" name="number" value={number} />
    <div className="palace-fields">
      <label>Carrier<input name="carrier" required minLength={2} maxLength={60} placeholder="For example: Blue Dart" /></label>
      <label>Tracking (AWB) number<input name="trackingNumber" required minLength={4} maxLength={40} autoComplete="off" spellCheck={false} /></label>
      <label>Tracking link <small>(optional, https)</small><input name="trackingUrl" type="url" pattern="https://.*" maxLength={300} placeholder="https://" /></label>
      <label>Expected delivery<input name="expectedBy" type="date" required min={today} max={latest} /></label>
    </div>
    <label>Staff note <small>(optional, not shown to the customer)</small><input name="note" maxLength={250} /></label>
    <small>Dispatching issues the tax invoice using the seller details in Settings.</small>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Dispatching…" : "Dispatch order"}</button>
  </form>;
}
