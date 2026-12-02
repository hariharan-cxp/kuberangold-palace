"use client";

import { useActionState, useState } from "react";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { Choice, Field, FormError } from "@/components/workspace/form";
import type { OrderReturn } from "@/lib/order/types";
import { staffInspectReturn, staffReturnStep } from "@/lib/staff/after-sales-actions";

/** The next step for a return: approve or reject, mark picked up, or receive and inspect each item. */
export function ReturnActions({ ret }: { ret: OrderReturn }) {
  const [stepState, step, stepping] = useActionState(staffReturnStep, {});
  const [inspectState, inspect, inspecting] = useActionState(staffInspectReturn, {});
  const [choice, setChoice] = useState<Record<string, string>>({});
  if (ret.status === "requested") return <div className="ws-grid-2">
    <form action={step} className="ws-inline-form">
      <h3 style={{ fontSize: 15 }}>Approve</h3>
      <input type="hidden" name="reference" value={ret.reference} /><input type="hidden" name="step" value="approve" />
      <p className="ws-muted" style={{ margin: 0 }}>Palace arranges and pays for the pickup.</p>
      <div className="ws-actions"><button className="ws-btn ws-btn--primary" disabled={stepping}>Approve return</button></div>
    </form>
    <form action={step} className="ws-inline-form">
      <h3 style={{ fontSize: 15 }}>Reject</h3>
      <FormError error={stepState.error} />
      <input type="hidden" name="reference" value={ret.reference} /><input type="hidden" name="step" value="reject" />
      <Field label="Reason the customer sees" required><input name="reason" required minLength={3} maxLength={250} /></Field>
      <div className="ws-actions"><ConfirmSubmit variant="danger" label="Reject return" pending={stepping} title="Reject this return?" confirmLabel="Reject return"
        message="The customer keeps the items and sees your reason. A rejected return can't be reopened; they can request a new one within the return window." /></div>
    </form>
  </div>;
  if (ret.status === "approved") return <form action={step} className="ws-inline-form">
    <FormError error={stepState.error} />
    <input type="hidden" name="reference" value={ret.reference} /><input type="hidden" name="step" value="picked-up" />
    <p className="ws-muted" style={{ margin: 0 }}>Mark it picked up once the courier has collected the parcel.</p>
    <div className="ws-actions"><button className="ws-btn ws-btn--primary" disabled={stepping}>Mark picked up</button></div>
  </form>;
  if (ret.status === "picked_up") return <form action={inspect} className="ws-inline-form">
    <FormError error={inspectState.error} />
    <input type="hidden" name="reference" value={ret.reference} />
    {ret.lines.map((line) => <div key={line.sku} className="ws-subsection">
      <div className="ws-subsection-head"><h3>{line.quantity} × {line.name} · size {line.size}</h3><span className="ws-mono ws-muted">{line.sku}</span></div>
      <input type="hidden" name="sku" value={line.sku} />
      <div className="ws-choices ws-choices--grid">
        <Choice type="radio" name={"disposition-" + line.sku} value="restock" required onChange={() => setChoice({ ...choice, [line.sku]: "restock" })}
          hint="Back on sale">Restock</Choice>
        <Choice type="radio" name={"disposition-" + line.sku} value="write_off" onChange={() => setChoice({ ...choice, [line.sku]: "write_off" })}
          hint="Damaged or not resaleable">Write off</Choice>
      </div>
      {choice[line.sku] === "write_off" && <Field label="Reason for writing off" required><input name={"reason-" + line.sku} required minLength={3} maxLength={250} /></Field>}
    </div>)}
    <div className="ws-actions"><ConfirmSubmit variant="primary" tone="primary" label="Save inspection and refund" pending={inspecting} title="Save the inspection?"
      confirmLabel="Save and refund" message={`This issues the credit note and refunds ₹${ret.amount} to the original payment method. It can't be undone.`} /></div>
  </form>;
  return null;
}
