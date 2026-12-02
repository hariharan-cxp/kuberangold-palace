"use client";

import { useActionState } from "react";
import { staffRecordBankTransfer, staffRefundLatePayment, staffRetryRefund } from "@/lib/staff/after-sales-actions";
import type { Refund } from "@/lib/order/types";

/** Retry for a failed gateway or wallet refund; Record transfer for a pending bank-transfer refund. */
export function RefundActions({ refund, today }: { refund: Refund; today: string }) {
  const [retryState, retry, retrying] = useActionState(staffRetryRefund, {});
  const [transferState, transfer, recording] = useActionState(staffRecordBankTransfer, {});
  if (refund.status === "failed" && refund.destination !== "bank_transfer") return <form action={retry} className="palace-inline-form">
    <input type="hidden" name="reference" value={refund.reference} />
    <button disabled={retrying}>{retrying ? "Retrying…" : "Retry"}</button>
    {retryState.error && <p role="alert">{retryState.error}</p>}
  </form>;
  if (refund.status === "pending" && refund.destination === "bank_transfer") return <form action={transfer} className="palace-inline-form">
    <input type="hidden" name="reference" value={refund.reference} />
    <label>UTR<input name="utr" required minLength={6} maxLength={30} autoComplete="off" /></label>
    <label>Sent on<input name="paidOn" type="date" required max={today} defaultValue={today} /></label>
    <button disabled={recording}>{recording ? "Saving…" : "Record transfer"}</button>
    {transferState.error && <p role="alert">{transferState.error}</p>}
  </form>;
  return null;
}

export function LatePaymentRefund({ payment }: { payment: string }) {
  const [state, action, pending] = useActionState(staffRefundLatePayment, {});
  return <form action={action} className="palace-inline-form">
    <input type="hidden" name="payment" value={payment} />
    <button disabled={pending}>{pending ? "Refunding…" : "Refund"}</button>
    {state.error && <p role="alert">{state.error}</p>}
  </form>;
}
