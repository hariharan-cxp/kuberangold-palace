"use client";

import { useActionState, useRef, useState } from "react";
import { staffRecordReceipt } from "@/lib/stock/stock-actions";
import type { StockLevel, Vendor } from "@/lib/stock/types";

/**
 * A new stock receipt: vendor, their invoice number, date received and SKU lines. Saving adds the stock;
 * a saved receipt can't be edited, so mistakes are fixed with a stock adjustment.
 */
export function StockReceiptForm({ vendors, skus, showCost, today }: { vendors: Vendor[]; skus: StockLevel[]; showCost: boolean; today: string }) {
  const [state, action, pending] = useActionState(staffRecordReceipt, {});
  const counter = useRef(1);
  const [rows, setRows] = useState([0]);
  return <form action={action} className="palace-editor">
    <div className="palace-fields">
      <label>Vendor<select name="vendorReference" required defaultValue="">
        <option value="" disabled>Choose a vendor</option>
        {vendors.map((v) => <option key={v.reference} value={v.reference}>{v.name} ({v.reference})</option>)}
      </select></label>
      <label>Vendor invoice or delivery note no.<input name="supplierReference" required maxLength={60} /></label>
      <label>Received on<input name="receivedOn" type="date" required max={today} defaultValue={today} /></label>
    </div>
    <datalist id="receipt-skus">{skus.map((s) => <option key={s.sku} value={s.sku}>{s.productName}{s.size ? " · " + s.size : ""}</option>)}</datalist>
    <fieldset className="palace-receipt-lines"><legend>Items received</legend>
      {rows.map((id, index) => <div key={id} className="palace-fields">
        <label>SKU<input name="sku" list="receipt-skus" required={index === 0} maxLength={50} autoComplete="off" /></label>
        <label>Quantity<input name="quantity" inputMode="numeric" pattern="[1-9][0-9]*" maxLength={6} required={index === 0} /></label>
        {showCost && <label>Cost per unit (₹) <small>(optional)</small><input name="unitCost" inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" maxLength={12} /></label>}
        {rows.length > 1 && <button type="button" className="palace-secondary" onClick={() => setRows((r) => r.filter((x) => x !== id))}>Remove</button>}
      </div>)}
      <button type="button" className="palace-secondary" disabled={rows.length >= 200} onClick={() => setRows((r) => [...r, counter.current++])}>Add another SKU</button>
    </fieldset>
    <label>Notes <small>(optional)</small><textarea name="notes" maxLength={500} rows={2} /></label>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : "Save receipt and add stock"}</button>
  </form>;
}
