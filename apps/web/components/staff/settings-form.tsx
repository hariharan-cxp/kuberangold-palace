"use client";

import { useActionState } from "react";
import { staffSaveSettings } from "@/lib/staff/payment-review-actions";

const fields: [string, string, string][] = [
  ["manual_payment.account_name", "Account name", "As the bank shows it"],
  ["manual_payment.account_number", "Account number", ""],
  ["manual_payment.ifsc", "IFSC", "11 characters, for example SBIN0001234"],
  ["manual_payment.bank_name", "Bank", ""],
  ["manual_payment.branch", "Branch (optional)", ""],
  ["manual_payment.upi_id", "UPI ID", "For example palace@bank"],
];

/** The bank details customers pay into for Manual payment. Every change needs a reason and is recorded. */
const sellerFields: [string, string, string][] = [
  ["seller.legal_name", "Legal name", "As registered for GST"],
  ["seller.address", "Registered address", "Printed on every invoice"],
  ["seller.gstin", "GSTIN", "15 characters, for example 33ABCDE1234F1Z5"],
  ["seller.pan", "PAN (optional)", ""],
];

export function SettingsForm({ values, states }: { values: Record<string, string>; states: string[] }) {
  const [state, action, pending] = useActionState(staffSaveSettings, {});
  return <form action={action} className="palace-editor">
    <fieldset>
      <legend>Manual payment</legend>
      <label className="palace-inline"><input type="checkbox" name="manual_payment.enabled" defaultChecked={values["manual_payment.enabled"] === "true"} />
        Offer Manual payment at checkout</label>
      <small>Customers see these details on the payment page. Manual payment can be switched on only when every detail except the branch is filled in.</small>
      <div className="palace-fields">
        {fields.map(([key, label, hint]) => <label key={key}>{label}<input name={key} defaultValue={values[key] ?? ""} maxLength={80} autoComplete="off" spellCheck={false} />
          {hint && <small>{hint}</small>}</label>)}
      </div>
    </fieldset>
    <fieldset>
      <legend>Seller details for invoices</legend>
      <small>Tax invoices are issued at dispatch. GST is split CGST + SGST when the billing state matches the seller&apos;s state, otherwise IGST.</small>
      <div className="palace-fields">
        {sellerFields.map(([key, label, hint]) => <label key={key}>{label}<input name={key} defaultValue={values[key] ?? ""} maxLength={key === "seller.address" ? 250 : 80}
          autoComplete="off" spellCheck={false} />{hint && <small>{hint}</small>}</label>)}
        <label>State<select name="seller.state" defaultValue={values["seller.state"] ?? ""}>
          <option value="">Choose a state</option>{states.map((s) => <option key={s}>{s}</option>)}</select></label>
      </div>
    </fieldset>
    <label>Reason<input name="reason" required minLength={3} maxLength={200} placeholder="For example: new current account" /></label>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : "Save settings"}</button>
  </form>;
}
