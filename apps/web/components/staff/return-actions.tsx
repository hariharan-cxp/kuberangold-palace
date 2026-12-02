"use client";

import { useActionState, useState } from "react";
import { staffInspectReturn, staffReturnStep } from "@/lib/staff/after-sales-actions";
import type { OrderReturn } from "@/lib/order/types";

/** The next step for a return: approve or reject, mark picked up, or inspect each item. */
export function ReturnActions({ ret }: { ret: OrderReturn }) {
  const [stepState, step, stepping] = useActionState(staffReturnStep, {});
  const [inspectState, inspect, inspecting] = useActionState(staffInspectReturn, {});
  const [choice, setChoice] = useState<Record<string, string>>({});
  if (ret.status === "requested") return <div className="palace-decision">
    <form action={step} className="palace-editor">
      <h3>Approve</h3>
      <input type="hidden" name="reference" value={ret.reference} /><input type="hidden" name="step" value="approve" />
      <small>Palace arranges and pays for the pickup.</small>
      <button disabled={stepping}>Approve return</button>
    </form>
    <form action={step} className="palace-editor">
      <h3>Reject</h3>
      <input type="hidden" name="reference" value={ret.reference} /><input type="hidden" name="step" value="reject" />
      <label>Reason (the customer sees this)<input name="reason" required minLength={3} maxLength={250} /></label>
      {stepState.error && <p role="alert">{stepState.error}</p>}
      <button className="palace-secondary" disabled={stepping}>Reject return</button>
    </form>
  </div>;
  if (ret.status === "approved") return <form action={step} className="palace-editor">
    <input type="hidden" name="reference" value={ret.reference} /><input type="hidden" name="step" value="picked-up" />
    <p>Mark it picked up once the courier has collected the parcel.</p>
    {stepState.error && <p role="alert">{stepState.error}</p>}
    <button disabled={stepping}>Mark picked up</button>
  </form>;
  if (ret.status === "picked_up") return <form action={inspect} className="palace-editor">
    <h3>Receive and inspect</h3>
    <input type="hidden" name="reference" value={ret.reference} />
    {ret.lines.map((line) => <fieldset key={line.sku}>
      <legend>{line.quantity} × {line.name} · size {line.size} · {line.sku}</legend>
      <input type="hidden" name="sku" value={line.sku} />
      <label className="palace-check"><input type="radio" name={"disposition-" + line.sku} value="restock" required
        onChange={() => setChoice({ ...choice, [line.sku]: "restock" })} /> Restock: back on sale</label>
      <label className="palace-check"><input type="radio" name={"disposition-" + line.sku} value="write_off"
        onChange={() => setChoice({ ...choice, [line.sku]: "write_off" })} /> Write off: damaged or not resaleable</label>
      {choice[line.sku] === "write_off" && <label>Reason<input name={"reason-" + line.sku} required minLength={3} maxLength={250} /></label>}
    </fieldset>)}
    <small>Saving issues the credit note and refunds ₹{ret.amount} to the original payment method.</small>
    {inspectState.error && <p role="alert">{inspectState.error}</p>}
    <button disabled={inspecting}>{inspecting ? "Saving…" : "Save inspection and refund"}</button>
  </form>;
  return null;
}
