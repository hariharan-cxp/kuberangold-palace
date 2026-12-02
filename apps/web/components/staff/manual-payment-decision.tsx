"use client";

import { useActionState } from "react";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { Field, FormError } from "@/components/workspace/form";
import { staffApproveManualPayment, staffRejectManualPayment } from "@/lib/staff/payment-review-actions";
import type { ManualPaymentReview } from "@/lib/staff/payment-review-types";

/** Approve (the amount received must equal the order total) or reject (with a reason the customer sees). */
export function ManualPaymentDecision({ review }: { review: ManualPaymentReview }) {
  const [approveState, approve, approving] = useActionState(staffApproveManualPayment, {});
  const [rejectState, reject, rejecting] = useActionState(staffRejectManualPayment, {});
  return <div className="ws-grid-2">
    <form action={approve} className="ws-inline-form">
      <h3 style={{ fontSize: 15 }}>Approve</h3>
      <FormError error={approveState.error} />
      <input type="hidden" name="reference" value={review.paymentReference} />
      <Field label="Amount received (₹)" required hint={`As on the bank statement. It must equal the order total of ₹${review.orderAmount}.`}>
        <input name="amountReceived" required inputMode="decimal" placeholder={review.orderAmount} /></Field>
      <Field label="Note" required><input name="note" required minLength={3} maxLength={250} placeholder="For example: matched on 2 Dec statement" /></Field>
      <div className="ws-actions"><button className="ws-btn ws-btn--primary" disabled={approving || rejecting}>{approving ? "Approving…" : "Approve payment"}</button></div>
    </form>
    <form action={reject} className="ws-inline-form">
      <h3 style={{ fontSize: 15 }}>Reject</h3>
      <FormError error={rejectState.error} />
      <input type="hidden" name="reference" value={review.paymentReference} />
      <Field label="Reason the customer sees" required><input name="reason" required minLength={3} maxLength={250} placeholder="For example: no credit found for this UTR" /></Field>
      <div className="ws-actions"><ConfirmSubmit variant="danger" label="Reject payment" pending={rejecting} pendingLabel="Rejecting…" title="Reject this payment?"
        confirmLabel="Reject payment" message="The order ends as “Payment not received” and its items are released back to stock." /></div>
    </form>
  </div>;
}
