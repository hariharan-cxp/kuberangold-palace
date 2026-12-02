"use client";

import { useActionState } from "react";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { Field, FormError, Row } from "@/components/workspace/form";
import type { Refund } from "@/lib/order/types";
import { staffRecordBankTransfer, staffRefundLatePayment, staffRetryRefund } from "@/lib/staff/after-sales-actions";

/** Retry for a failed gateway or wallet refund (same KP-REF, so it can't pay twice); Record transfer for a pending bank transfer. */
export function RefundActions({ refund, today }: { refund: Refund; today: string }) {
  const [retryState, retry, retrying] = useActionState(staffRetryRefund, {});
  const [transferState, transfer, recording] = useActionState(staffRecordBankTransfer, {});
  if (refund.status === "failed" && refund.destination !== "bank_transfer") return <form action={retry} className="ws-inline-form">
    <FormError error={retryState.error} />
    <input type="hidden" name="reference" value={refund.reference} />
    <p className="ws-muted" style={{ margin: 0 }}>The retry uses the same refund reference, so the customer can&apos;t be paid twice.</p>
    <div className="ws-actions"><button className="ws-btn ws-btn--primary" disabled={retrying}>{retrying ? "Retrying…" : "Retry refund"}</button></div>
  </form>;
  if (refund.status === "pending" && refund.destination === "bank_transfer") return <form action={transfer} className="ws-inline-form">
    <FormError error={transferState.error} />
    <input type="hidden" name="reference" value={refund.reference} />
    <Row>
      <Field label="UTR of the transfer" required><input name="utr" required minLength={6} maxLength={30} autoComplete="off" spellCheck={false} /></Field>
      <Field label="Sent on" required><input name="paidOn" type="date" required max={today} defaultValue={today} /></Field>
    </Row>
    <div className="ws-actions"><ConfirmSubmit variant="primary" tone="primary" label="Record transfer" pending={recording} title="Record this bank transfer?"
      confirmLabel="Record transfer" message={`This marks ${refund.reference} as refunded. Record it only after the money has left the bank account.`} /></div>
  </form>;
  return null;
}

export function LatePaymentRefund({ payment, amount }: { payment: string; amount: string }) {
  const [state, action, pending] = useActionState(staffRefundLatePayment, {});
  return <form action={action}>
    <input type="hidden" name="payment" value={payment} />
    <ConfirmSubmit variant="primary" tone="primary" label="Refund" pending={pending} pendingLabel="Refunding…" title={`Refund ${payment}?`} confirmLabel="Refund"
      message={`What's left of this payment (up to ₹${amount}) is refunded to the payer by the original method.`} />
    {state.error && <p className="ws-negative" role="alert">{state.error}</p>}
  </form>;
}
