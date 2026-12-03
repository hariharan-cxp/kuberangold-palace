"use client";

import { useActionState } from "react";
import { StepDialog } from "@/components/staff/step-dialog";
import { Choice, Field, FormError } from "@/components/workspace/form";
import type { CustomerOrder } from "@/lib/order/types";
import { staffPackOrder } from "@/lib/staff/fulfilment-actions";

/** The pack checklist: each piece's BIS HUID, then items, hallmark and packaging checked. */
export function PackOrderForm({ order }: { order: CustomerOrder }) {
  const [state, action, pending] = useActionState(staffPackOrder, {});
  return <StepDialog label="Mark packed" title="Pack the order" formId="ws-pack" submitLabel="Mark packed" pending={pending}>
    <form id="ws-pack" action={action} className="ws-stack">
      <FormError error={state.error} />
      <input type="hidden" name="number" value={order.number} />
      {order.lines.map((line) => <div key={line.sku} className="ws-stack" style={{ gap: 6 }}>
        <strong>{line.quantity} × {line.name} · size {line.size} <span className="ws-mono ws-muted" style={{ fontWeight: 400 }}>{line.sku}</span></strong>
        <input type="hidden" name="sku" value={line.sku} />
        {Array.from({ length: line.quantity }, (_, i) => <Field key={i} label={line.quantity > 1 ? `HUID, piece ${i + 1}` : "HUID"} optional
          hint="6 letters or digits from the hallmark.">
          <input name={"huid-" + line.sku} maxLength={6} pattern="[A-Za-z0-9]{6}" autoComplete="off" spellCheck={false} style={{ textTransform: "uppercase" }} /></Field>)}
      </div>)}
      <div className="ws-choices">
        <Choice type="checkbox" name="itemsMatch" required>Every piece matches its SKU and size</Choice>
        <Choice type="checkbox" name="hallmarkChecked" required>Hallmark checked on every piece</Choice>
        <Choice type="checkbox" name="packagingSealed" required>Packed in tamper-evident packaging and sealed</Choice>
      </div>
    </form>
  </StepDialog>;
}
