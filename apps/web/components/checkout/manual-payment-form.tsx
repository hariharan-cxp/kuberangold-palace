"use client";

import { useActionState, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { formatPrice } from "@/lib/format/currency";
import { customerSubmitManualPayment } from "@/lib/order/payment-actions";
import type { ManualPaymentDetails } from "@/lib/order/payment-types";

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return <div className="sf-copy-row">
    <dt>{label}</dt>
    <dd><span>{value}</span>
      <button type="button" className="sf-copy" onClick={async () => {
        await navigator.clipboard?.writeText(value).catch(() => undefined);
        setCopied(true); setTimeout(() => setCopied(false), 1500);
      }} aria-label={"Copy " + label}>{copied ? "Copied" : "Copy"}</button></dd>
  </div>;
}

/**
 * Manual payment: pay Palace's account by bank transfer or UPI, then submit the transaction reference (UTR).
 * Staff confirm it against the bank statement; the items stay reserved until they decide.
 */
export function ManualPaymentForm({ orderNumber, amount, details, today }: { orderNumber: string; amount: string; details: ManualPaymentDetails; today: string }) {
  const [state, action, pending] = useActionState(customerSubmitManualPayment, {});
  const [key] = useState(() => crypto.randomUUID());
  const [paid, setPaid] = useState(amount);
  const differs = paid.trim() !== "" && Number(paid.replace(/,/g, "")) !== Number(amount);
  return <div className="sf-manual">
    <p className="sf-note"><Icon name="transfer" size={16} />Pay by bank transfer (NEFT, RTGS or IMPS) or UPI, then enter the transaction reference below.</p>
    <dl className="sf-bank-details">
      <CopyRow label="Account name" value={details.accountName} />
      <CopyRow label="Account number" value={details.accountNumber} />
      <CopyRow label="IFSC" value={details.ifsc} />
      <div className="sf-copy-row"><dt>Bank</dt><dd><span>{details.bankName}{details.branch ? ", " + details.branch : ""}</span></dd></div>
      <CopyRow label="UPI ID" value={details.upiId} />
    </dl>
    <p className="sf-pay-exact">Pay exactly <strong>{formatPrice(amount)}</strong></p>
    <form action={action} className="sf-manual-form">
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <input type="hidden" name="idempotencyKey" value={key} />
      <label className="sf-field">Transaction reference (UTR)<input name="utr" required minLength={6} maxLength={34} autoComplete="off" spellCheck={false}
        placeholder="From your bank or UPI app" /></label>
      <div className="sf-card-row sf-card-row--two">
        <label className="sf-field">Payment date<input name="paidOn" type="date" required max={today} defaultValue={today} /></label>
        <label className="sf-field">Amount paid (₹)<input name="amount" required inputMode="decimal" value={paid} onChange={(e) => setPaid(e.target.value)} /></label>
      </div>
      {differs && <p className="sf-form-warning" role="status">This is different from the order total of {formatPrice(amount)}. We can only confirm the order when the full amount arrives.</p>}
      <label className="sf-field">Paid from <small>(optional)</small><input name="paidFrom" maxLength={60} placeholder="For example: your bank or UPI app" /></label>
      {state.error && <p className="sf-form-error" role="alert">{state.error}</p>}
      <div className="sf-pay-action">
        <span><small>Amount to pay</small><strong>{formatPrice(amount)}</strong></span>
        <button className="sf-button sf-pay-button" disabled={pending}>{pending ? "Submitting…" : "Submit for verification"}</button>
      </div>
      <p className="sf-muted sf-small">Your items stay reserved while we check our bank statement. We&apos;ll confirm your order once the payment is verified.</p>
    </form>
  </div>;
}
