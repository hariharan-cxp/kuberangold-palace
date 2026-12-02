"use client";

import { useActionState, useState } from "react";
import { formatPrice } from "@/lib/format/currency";
import { customerRequestReturn } from "@/lib/order/after-sales-actions";
import { returnReasonLabels } from "@/lib/order/order-labels";
import type { CustomerOrder, ReturnReason } from "@/lib/order/types";

/** Return items: choose how many of each, a reason, and send. Palace collects the parcel free of charge. */
export function ReturnRequestForm({ order, daysLeft }: { order: CustomerOrder; daysLeft: number }) {
  const [state, action, pending] = useActionState(customerRequestReturn, {});
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [reason, setReason] = useState<ReturnReason | "">("");
  const lines = order.lines.filter((line) => (order.returnable[line.sku] ?? 0) > 0);
  const total = lines.reduce((sum, line) => sum + (counts[line.sku] ?? 0) * Number(line.unitPrice), 0);
  if (!open) return <div className="sf-return-offer">
    <p><strong>Not quite right?</strong> You can return items for {daysLeft} more day{daysLeft === 1 ? "" : "s"}. Pickup is free.</p>
    <button type="button" className="sf-button sf-button--outline sf-button--small" onClick={() => setOpen(true)}>Return items</button>
  </div>;
  return <form action={action} className="sf-after-sales-form" aria-labelledby="sf-return-title">
    <input type="hidden" name="number" value={order.number} />
    <h2 id="sf-return-title">Return items</h2>
    <fieldset className="sf-return-lines"><legend>Items to return</legend>
      {lines.map((line) => <label key={line.sku} className="sf-return-line">
        <input type="hidden" name="sku" value={line.sku} />
        <span>{line.image ? <img src={line.image} alt="" /> : null}</span>
        <span><strong>{line.name}</strong><br /><span className="sf-muted">Size {line.size} · {formatPrice(line.unitPrice)} each</span></span>
        <select name={"quantity-" + line.sku} value={counts[line.sku] ?? 0} aria-label={"Quantity of " + line.name + " to return"}
          onChange={(e) => setCounts({ ...counts, [line.sku]: Number(e.target.value) })}>
          {Array.from({ length: (order.returnable[line.sku] ?? 0) + 1 }, (_, n) => <option key={n} value={n}>{n === 0 ? "Keep item" : `Return ${n} ${n === 1 ? "item" : "items"}`}</option>)}
        </select>
      </label>)}
    </fieldset>
    <fieldset className="sf-return-reasons">
      <legend>Reason for return</legend>
      <div className="sf-return-reason-options">
        {(Object.keys(returnReasonLabels) as ReturnReason[]).map((key) => <label key={key} className="sf-chip-radio">
          <input type="radio" name="reason" value={key} required checked={reason === key} onChange={() => setReason(key)} />
          <span>{returnReasonLabels[key]}</span>
        </label>)}
      </div>
    </fieldset>
    <label><span>Additional details {reason !== "other" && <span className="sf-muted">(optional)</span>}</span>
      <textarea name="note" rows={3} maxLength={500} required={reason === "other"} /></label>
    {total > 0 && <p>Refund for these items: <strong>{formatPrice(total.toFixed(2))}</strong>, to your original payment method once we&apos;ve checked them.
      The delivery fee isn&apos;t refunded for returns.</p>}
    {state.error && <p className="sf-form-error" role="alert">{state.error}</p>}
    <div className="sf-form-actions">
      <button className="sf-button" disabled={pending || total === 0}>{pending ? "Sending…" : "Request return"}</button>
      <button type="button" className="sf-button sf-button--outline" onClick={() => setOpen(false)} disabled={pending}>Cancel</button>
    </div>
  </form>;
}
