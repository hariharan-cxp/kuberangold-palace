"use client";

import { useActionState } from "react";
import { staffPackOrder } from "@/lib/staff/fulfilment-actions";
import type { CustomerOrder } from "@/lib/order/types";

/** The pack checklist: each piece against its SKU and size, its BIS HUID, then hallmark and packaging. */
export function PackOrderForm({ order }: { order: CustomerOrder }) {
  const [state, action, pending] = useActionState(staffPackOrder, {});
  return <form action={action} className="palace-editor">
    <h3>Pack checklist</h3>
    <input type="hidden" name="number" value={order.number} />
    {order.lines.map((line) => <fieldset key={line.sku}>
      <legend>{line.name} · size {line.size} · {line.sku} × {line.quantity}</legend>
      <input type="hidden" name="sku" value={line.sku} />
      <div className="palace-fields">
        {Array.from({ length: line.quantity }, (_, i) => <label key={i}>HUID, piece {i + 1} <small>(optional for now)</small>
          <input name={"huid-" + line.sku} maxLength={6} pattern="[A-Za-z0-9]{6}" placeholder="6 letters or digits" autoComplete="off" spellCheck={false}
            style={{ textTransform: "uppercase" }} /></label>)}
      </div>
    </fieldset>)}
    <label className="palace-check"><input type="checkbox" name="itemsMatch" required /> Every piece matches its SKU and size</label>
    <label className="palace-check"><input type="checkbox" name="hallmarkChecked" required /> Hallmark checked on every piece</label>
    <label className="palace-check"><input type="checkbox" name="packagingSealed" required /> Packed in tamper-evident packaging and sealed</label>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : "Mark packed"}</button>
  </form>;
}
