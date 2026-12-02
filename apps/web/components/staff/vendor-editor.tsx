"use client";

import { useActionState } from "react";
import { staffSaveVendor, staffSetVendorActive } from "@/lib/stock/stock-actions";
import type { Vendor } from "@/lib/stock/types";

/** Add or edit a vendor. Edits carry the version so a concurrent change is refused. */
export function VendorEditor({ vendor }: { vendor?: Vendor }) {
  const [state, action, pending] = useActionState(staffSaveVendor, {});
  return <form action={action} className="palace-editor">
    {vendor && <><input type="hidden" name="reference" value={vendor.reference} /><input type="hidden" name="version" value={vendor.version} /></>}
    <div className="palace-fields">
      <label>Vendor name<input name="name" required minLength={2} maxLength={80} defaultValue={vendor?.name} /></label>
      <label>GSTIN <small>(optional)</small><input name="gstin" maxLength={15} pattern="[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z][Zz][0-9A-Za-z]"
        title="15-character GSTIN, for example 33ABCDE1234F1Z5" defaultValue={vendor?.gstin ?? ""} style={{ textTransform: "uppercase" }} /></label>
      <label>Contact person<input name="contactPerson" maxLength={80} defaultValue={vendor?.contactPerson ?? ""} /></label>
      <label>Phone<input name="phone" type="tel" maxLength={20} defaultValue={vendor?.phone ?? ""} /></label>
      <label>Email<input name="email" type="email" maxLength={254} defaultValue={vendor?.email ?? ""} /></label>
      <label>City<input name="city" maxLength={60} defaultValue={vendor?.city ?? ""} /></label>
    </div>
    <label>Notes<textarea name="notes" maxLength={500} rows={3} defaultValue={vendor?.notes} /></label>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : vendor ? "Save vendor" : "Add vendor"}</button>
  </form>;
}

export function VendorActiveForm({ vendor }: { vendor: Vendor }) {
  const [state, action, pending] = useActionState(staffSetVendorActive, {});
  return <form action={action} className="palace-inline">
    <input type="hidden" name="reference" value={vendor.reference} />
    <input type="hidden" name="active" value={String(!vendor.active)} />
    <button className="palace-secondary" disabled={pending}>{vendor.active ? "Deactivate vendor" : "Reactivate vendor"}</button>
    <small>{vendor.active ? "A deactivated vendor can't be chosen for new stock receipts. Past receipts stay." : "Reactivate to record new stock receipts from this vendor."}</small>
    {state.error && <p role="alert">{state.error}</p>}
  </form>;
}
