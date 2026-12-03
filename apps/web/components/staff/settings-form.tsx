"use client";

import { useActionState } from "react";
import { Choice, Field, FormActions, FormError, RequiredLegend, Row, Section } from "@/components/workspace/form";
import { staffSaveSettings } from "@/lib/staff/payment-review-actions";

const input = (key: string, values: Record<string, string>, max = 80) =>
  <input name={key} defaultValue={values[key] ?? ""} maxLength={max} autoComplete="off" spellCheck={false} />;

/** Manual payment bank details and the seller details printed on invoices. Every change needs a reason and is recorded. */
export function SettingsForm({ values, states }: { values: Record<string, string>; states: string[] }) {
  const [state, action, pending] = useActionState(staffSaveSettings, {});
  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    <Section title="Manual payment" description="Customers see these details on the payment page. It can be switched on only when every detail except the branch is filled in.">
      <div className="ws-choices">
        <Choice type="checkbox" name="manual_payment.enabled" defaultChecked={values["manual_payment.enabled"] === "true"}
          hint="Customers pay by bank transfer or UPI and staff verify each payment.">Offer Manual payment at checkout</Choice>
      </div>
      <Row>
        <Field label="Account name" hint="As the bank shows it.">{input("manual_payment.account_name", values)}</Field>
        <Field label="Account number">{input("manual_payment.account_number", values)}</Field>
      </Row>
      <Row>
        <Field label="IFSC" hint="11 characters, for example SBIN0001234.">{input("manual_payment.ifsc", values)}</Field>
        <Field label="UPI ID" hint="For example palace@bank.">{input("manual_payment.upi_id", values)}</Field>
      </Row>
      <Row>
        <Field label="Bank">{input("manual_payment.bank_name", values)}</Field>
        <Field label="Branch" optional>{input("manual_payment.branch", values)}</Field>
      </Row>
    </Section>
    <Section title="Delivery" description="Applies at checkout to every PIN code that delivers. Leave blank to charge each PIN code's own fee.">
      <Field label="Free delivery on orders of (₹)" optional hint="Item total before delivery, in whole rupees, for example 10000. The bag shows customers how much more to add.">
        <input name="delivery.free_above" defaultValue={values["delivery.free_above"] ?? ""} inputMode="numeric" pattern="[0-9,]*" maxLength={10} autoComplete="off" placeholder="Off" /></Field>
    </Section>
    <Section title="Customer contact" description="Shown in the storefront footer. Leave a detail blank to hide it.">
      <Row>
        <Field label="Support phone" optional hint="10 digits, for example 044 2345 6789.">{input("store.support_phone", values, 20)}</Field>
        <Field label="WhatsApp" optional hint="The mobile number customers can message.">{input("store.whatsapp", values, 20)}</Field>
      </Row>
      <Row>
        <Field label="Support email" optional>{input("store.support_email", values, 120)}</Field>
        <Field label="Support hours" optional hint="For example Mon–Sat, 10 am – 7 pm.">{input("store.hours", values)}</Field>
      </Row>
    </Section>
    <Section title="Seller details for invoices" description="Tax invoices are issued at dispatch. GST is CGST + SGST when the billing state matches the seller's state, otherwise IGST.">
      <Field label="Legal name" hint="As registered for GST.">{input("seller.legal_name", values)}</Field>
      <Field label="Registered address" hint="Printed on every invoice.">{input("seller.address", values, 250)}</Field>
      <Row>
        <Field label="State"><select name="seller.state" defaultValue={values["seller.state"] ?? ""}>
          <option value="">Choose a state</option>{states.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="GSTIN" hint="15 characters, for example 33ABCDE1234F1Z5.">{input("seller.gstin", values)}</Field>
      </Row>
      <Field label="PAN" optional hint="Must match characters 3 to 12 of the GSTIN. The GSTIN's first two digits must be the state's GST code.">{input("seller.pan", values)}</Field>
    </Section>
    <Section title="Reason">
      <Field label="Reason for this change" required hint="Kept in the settings history."><input name="reason" required minLength={3} maxLength={200} placeholder="For example: new current account" /></Field>
    </Section>
    <FormActions cancelHref="/staff/settings" submitLabel="Save settings" pending={pending} />
  </form>;
}
