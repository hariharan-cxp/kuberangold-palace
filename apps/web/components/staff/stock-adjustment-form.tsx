"use client";

import { useActionState, useState } from "react";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { Choice, Field, FormActions, FormError, RequiredLegend, Section } from "@/components/workspace/form";
import { staffAdjustStock } from "@/lib/stock/stock-actions";

const reasons = ["Stock count correction", "Damaged", "Lost or missing", "Returned to vendor", "Correcting a stock receipt"];

/** Adds or removes units of one SKU. Every adjustment needs a reason and appears in the SKU's stock history. */
export function StockAdjustmentForm({ sku, stock, name }: { sku: string; stock: number; name: string }) {
  const [state, action, pending] = useActionState(staffAdjustStock, {});
  const [direction, setDirection] = useState("add");
  const [amount, setAmount] = useState("");
  const units = /^\d+$/.test(amount) ? Number(amount) : 0;
  const after = direction === "remove" ? stock - units : stock + units;
  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    <input type="hidden" name="sku" value={sku} />
    <Section title="Change" description={`${name} has ${stock} unit${stock === 1 ? "" : "s"} in stock now. Stock can't go below zero.`}>
      <fieldset className="ws-field" style={{ border: 0, padding: 0 }}>
        <legend className="ws-label">Direction<span className="ws-required" aria-hidden>*</span></legend>
        <div className="ws-choices ws-choices--grid">
          <Choice type="radio" name="direction" value="add" checked={direction === "add"} onChange={() => setDirection("add")} hint="Found in a count, or a receipt was short">Add units</Choice>
          <Choice type="radio" name="direction" value="remove" checked={direction === "remove"} onChange={() => setDirection("remove")} hint="Damaged, lost or returned to the vendor">Remove units</Choice>
        </div>
      </fieldset>
      <Field label="Units" required hint={units ? `Stock after this change: ${after}` : undefined}>
        <input name="amount" required inputMode="numeric" pattern="[1-9][0-9]*" maxLength={6} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      <Field label="Reason" required hint="Shown in the SKU's stock history.">
        <input name="reason" required minLength={3} maxLength={250} list="stock-reasons" placeholder="For example: stock count correction" /></Field>
      <datalist id="stock-reasons">{reasons.map((r) => <option key={r} value={r} />)}</datalist>
    </Section>
    <FormActions cancelHref={"/staff/stock/" + encodeURIComponent(sku)} submitLabel="Record adjustment" submit={
      <ConfirmSubmit variant="primary" tone="primary" label="Record adjustment" pending={pending} title="Record this adjustment?"
        message={`${direction === "remove" ? "Remove" : "Add"} ${units || "these"} unit${units === 1 ? "" : "s"} ${direction === "remove" ? "from" : "to"} ${sku}. Adjustments are permanent records; a mistake is corrected with another adjustment.`}
        confirmLabel="Record adjustment" />} />
  </form>;
}
