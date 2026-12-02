"use client";

import { useActionState } from "react";
import { staffAdjustStock } from "@/lib/stock/stock-actions";

const reasons = ["Stock count correction", "Damaged", "Lost or missing", "Returned to vendor", "Correcting a stock receipt"];

/** Adds or removes units of one SKU. Every adjustment needs a reason and appears in the SKU's stock history. */
export function StockAdjustmentForm({ sku, stock }: { sku: string; stock: number }) {
  const [state, action, pending] = useActionState(staffAdjustStock, {});
  return <form action={action} className="palace-editor">
    <input type="hidden" name="sku" value={sku} />
    <div className="palace-fields">
      <label>Change<select name="direction" defaultValue="add"><option value="add">Add units</option><option value="remove">Remove units</option></select></label>
      <label>Units<input name="amount" required inputMode="numeric" pattern="[1-9][0-9]*" maxLength={6} /></label>
      <label>Reason<input name="reason" required minLength={3} maxLength={250} list="stock-reasons" placeholder="For example: stock count correction" /></label>
    </div>
    <datalist id="stock-reasons">{reasons.map((r) => <option key={r} value={r} />)}</datalist>
    <small>Now in stock: {stock}. Stock can&apos;t go below zero.</small>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : "Record adjustment"}</button>
  </form>;
}
