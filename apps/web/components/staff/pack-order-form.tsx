"use client";

import { useActionState } from "react";
import { Choice, Field, FormError, Row } from "@/components/workspace/form";
import type { CustomerOrder } from "@/lib/order/types";
import { staffPackOrder } from "@/lib/staff/fulfilment-actions";

/** The pack checklist: each piece against its SKU and size, its BIS HUID, then hallmark and packaging. */
export function PackOrderForm({ order }: { order: CustomerOrder }) {
  const [state, action, pending] = useActionState(staffPackOrder, {});
  return <form action={action} className="ws-inline-form">
    <FormError error={state.error} />
    <input type="hidden" name="number" value={order.number} />
    {order.lines.map((line) => <div key={line.sku} className="ws-subsection">
      <div className="ws-subsection-head"><h3>{line.quantity} × {line.name} · size {line.size}</h3><span className="ws-mono ws-muted">{line.sku}</span></div>
      <input type="hidden" name="sku" value={line.sku} />
      <Row>{Array.from({ length: line.quantity }, (_, i) => <Field key={i} label={`HUID, piece ${i + 1}`} optional hint="6 letters or digits from the hallmark.">
        <input name={"huid-" + line.sku} maxLength={6} pattern="[A-Za-z0-9]{6}" autoComplete="off" spellCheck={false} style={{ textTransform: "uppercase" }} /></Field>)}</Row>
    </div>)}
    <div className="ws-choices">
      <Choice type="checkbox" name="itemsMatch" required>Every piece matches its SKU and size</Choice>
      <Choice type="checkbox" name="hallmarkChecked" required>Hallmark checked on every piece</Choice>
      <Choice type="checkbox" name="packagingSealed" required>Packed in tamper-evident packaging and sealed</Choice>
    </div>
    <div className="ws-actions"><button className="ws-btn ws-btn--primary" disabled={pending}>{pending ? "Saving…" : "Mark packed"}</button></div>
  </form>;
}
