"use client";

import { useActionState } from "react";
import { Field, FormActions, FormError, RequiredLegend, Row, Section } from "@/components/workspace/form";
import { staffSaveVendor } from "@/lib/stock/stock-actions";
import type { Vendor } from "@/lib/stock/types";

/** Add or edit a vendor. Edits carry the version so a change someone else saved first is refused. */
export function VendorForm({ vendor }: { vendor?: Vendor }) {
  const [state, action, pending] = useActionState(staffSaveVendor, {});
  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    {vendor && <><input type="hidden" name="reference" value={vendor.reference} /><input type="hidden" name="version" value={vendor.version} /></>}
    <Section title="Business">
      <Field label="Vendor name" required><input name="name" required minLength={2} maxLength={80} defaultValue={vendor?.name} /></Field>
      <Field label="GSTIN" optional hint="15 characters, for example 33ABCDE1234F1Z5.">
        <input name="gstin" maxLength={15} pattern="[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z][Zz][0-9A-Za-z]" title="15-character GSTIN, for example 33ABCDE1234F1Z5"
          defaultValue={vendor?.gstin ?? ""} style={{ textTransform: "uppercase" }} autoComplete="off" spellCheck={false} /></Field>
    </Section>
    <Section title="Contact">
      <Field label="Contact person" optional><input name="contactPerson" maxLength={80} defaultValue={vendor?.contactPerson ?? ""} /></Field>
      <Row>
        <Field label="Phone" optional><input name="phone" type="tel" maxLength={20} defaultValue={vendor?.phone ?? ""} /></Field>
        <Field label="Email" optional><input name="email" type="email" maxLength={254} defaultValue={vendor?.email ?? ""} /></Field>
      </Row>
      <Field label="City" optional><input name="city" maxLength={60} defaultValue={vendor?.city ?? ""} /></Field>
    </Section>
    <Section title="Notes" description="Only staff see these notes.">
      <Field label="Notes" optional><textarea name="notes" maxLength={500} rows={3} defaultValue={vendor?.notes} /></Field>
    </Section>
    <FormActions cancelHref={vendor ? "/staff/vendors/" + vendor.reference : "/staff/vendors"} submitLabel={vendor ? "Save vendor" : "Add vendor"} pending={pending} />
  </form>;
}
