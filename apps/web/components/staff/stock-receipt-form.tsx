"use client";

import { Plus, Trash2 } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { Field, FormActions, FormError, RequiredLegend, Row, Section } from "@/components/workspace/form";
import { staffRecordReceipt } from "@/lib/stock/stock-actions";
import type { StockLevel, Vendor } from "@/lib/stock/types";

/**
 * A new stock receipt: vendor, their invoice number, date received and SKU lines. Saving adds the stock; a saved receipt can't
 * be edited, so mistakes are fixed with a stock adjustment.
 */
export function StockReceiptForm({ vendors, skus, showCost, today }: { vendors: Vendor[]; skus: StockLevel[]; showCost: boolean; today: string }) {
  const [state, action, pending] = useActionState(staffRecordReceipt, {});
  const counter = useRef(1);
  const [rows, setRows] = useState([0]);
  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    <Section title="Vendor and invoice">
      <Field label="Vendor" required><select name="vendorReference" required defaultValue="">
        <option value="" disabled>Choose a vendor</option>
        {vendors.map((v) => <option key={v.reference} value={v.reference}>{v.name} ({v.reference})</option>)}
      </select></Field>
      <Row>
        <Field label="Vendor invoice or delivery note no." required><input name="supplierReference" required maxLength={60} autoComplete="off" /></Field>
        <Field label="Received on" required><input name="receivedOn" type="date" required max={today} defaultValue={today} /></Field>
      </Row>
    </Section>
    <Section title="Items received" description="One line per SKU, as on the vendor's invoice. Start typing to pick a SKU.">
      <datalist id="receipt-skus">{skus.map((s) => <option key={s.sku} value={s.sku}>{s.productName}{s.size ? " · " + s.size : ""}</option>)}</datalist>
      {rows.map((id, index) => <div key={id} className="ws-subsection">
        <div className="ws-subsection-head"><h3>Line {index + 1}</h3>
          {rows.length > 1 && <button type="button" className="ws-icon-btn" aria-label={`Remove line ${index + 1}`} data-tip="Remove line"
            onClick={() => setRows((r) => r.filter((x) => x !== id))}><Trash2 aria-hidden /></button>}</div>
        <Field label="SKU" required={index === 0}><input name="sku" list="receipt-skus" required={index === 0} maxLength={50} autoComplete="off" spellCheck={false} /></Field>
        <Row>
          <Field label="Quantity" required={index === 0}><input name="quantity" inputMode="numeric" pattern="[1-9][0-9]*" maxLength={6} required={index === 0} /></Field>
          {showCost && <Field label="Cost per unit (₹)" optional><input name="unitCost" inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" maxLength={12} /></Field>}
        </Row>
      </div>)}
      <div><button type="button" className="ws-btn" disabled={rows.length >= 200} onClick={() => setRows((r) => [...r, counter.current++])}>
        <Plus aria-hidden />Add another SKU</button></div>
    </Section>
    <Section title="Notes">
      <Field label="Notes" optional><textarea name="notes" maxLength={500} rows={2} /></Field>
    </Section>
    <FormActions cancelHref="/staff/stock-receipts" submitLabel="Save receipt" note="Saving adds the stock straight away." submit={
      <ConfirmSubmit variant="primary" tone="primary" label="Save receipt and add stock" pending={pending} title="Save this receipt?"
        message="The units are added to stock straight away. A saved receipt can't be edited; a mistake is corrected with a stock adjustment." confirmLabel="Save and add stock" />} />
  </form>;
}
