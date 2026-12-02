"use client";

import { useActionState } from "react";
import { staffApproveManualPayment, staffRejectManualPayment } from "@/lib/staff/payment-review-actions";
import type { ManualPaymentReview } from "@/lib/staff/payment-review-types";

/** Approve (amount received must equal the order total) or reject (with a reason the customer sees). */
export function ManualPaymentDecision({ review }: { review: ManualPaymentReview }) {
  const [approveState, approve, approving] = useActionState(staffApproveManualPayment, {});
  const [rejectState, reject, rejecting] = useActionState(staffRejectManualPayment, {});
  return <div className="palace-decision">
    <form action={approve} className="palace-editor">
      <h3>Approve</h3>
      <input type="hidden" name="reference" value={review.paymentReference} />
      <label>Amount received (₹)<input name="amountReceived" required inputMode="decimal" placeholder={review.orderAmount} />
        <small>As shown on the bank statement. It must equal the order total of ₹{review.orderAmount}.</small></label>
      <label>Note<input name="note" required minLength={3} maxLength={250} placeholder="For example: matched on 2 Dec statement" /></label>
      {approveState.error && <p role="alert">{approveState.error}</p>}
      <button disabled={approving || rejecting}>{approving ? "Approving…" : "Approve payment"}</button>
    </form>
    <form action={reject} className="palace-editor">
      <h3>Reject</h3>
      <input type="hidden" name="reference" value={review.paymentReference} />
      <label>Reason (the customer sees this)<input name="reason" required minLength={3} maxLength={250} placeholder="For example: no credit found for this UTR" /></label>
      <small>Rejecting ends the order as &ldquo;Payment not received&rdquo; and releases its stock.</small>
      {rejectState.error && <p role="alert">{rejectState.error}</p>}
      <button className="palace-secondary" disabled={approving || rejecting}>{rejecting ? "Rejecting…" : "Reject payment"}</button>
    </form>
  </div>;
}
