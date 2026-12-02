import { formatPrice } from "@/lib/format/currency";
import { refundDestination, refundStatusLabel, returnReasonLabels, returnStatusLabels } from "@/lib/order/order-labels";
import type { OrderReturn, Refund } from "@/lib/order/types";

const day = (value: string) => new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const returnSteps = ["requested", "approved", "picked_up", "received"] as const;

/** Each return with its own steps (Requested → Approved → Picked up → Received → Refunded), or the reason it wasn't accepted. */
export function OrderReturns({ returns, refunds }: { returns: OrderReturn[]; refunds: Refund[] }) {
  if (returns.length === 0) return null;
  return <section className="sf-after-sales" aria-labelledby="sf-returns-title">
    <h2 id="sf-returns-title">Returns</h2>
    {returns.map((r) => {
      const refund = refunds.find((f) => f.reference === r.refundReference);
      const reached = r.status === "rejected" ? 0 : returnSteps.indexOf(r.status);
      return <article key={r.reference} className="sf-return">
        <header><strong>{r.reference}</strong><span className="sf-muted">Requested {day(r.requestedAt)} · {returnReasonLabels[r.reason]}</span></header>
        <p>{r.lines.map((l) => `${l.quantity} × ${l.name} (size ${l.size})`).join(", ")} · {formatPrice(r.amount)}</p>
        {r.status === "rejected" ? <p className="sf-form-error">Not accepted: {r.rejectionReason}</p>
          : <ol className="sf-return-steps">
            {[...returnSteps.map((s) => returnStatusLabels[s]), "Refunded"].map((label, i) => {
              const done = i <= reached || (i === 4 && refund?.status === "succeeded");
              return <li key={label} className={done ? "sf-return-step--done" : undefined}>{label}</li>;
            })}
          </ol>}
        {r.status === "approved" && <p className="sf-muted">We&apos;ll contact you to arrange a free pickup. Keep the items in their original packaging.</p>}
      </article>;
    })}
  </section>;
}

/** Refund cards: amount, where it's going and its progress, with the reference once paid. */
export function OrderRefunds({ refunds }: { refunds: Refund[] }) {
  if (refunds.length === 0) return null;
  return <section className="sf-after-sales" aria-labelledby="sf-refunds-title">
    <h2 id="sf-refunds-title">Refunds</h2>
    {refunds.map((refund) => <article key={refund.reference} className="sf-refund">
      <div><strong>{formatPrice(refund.amount)}</strong><span className="sf-muted">{refundDestination(refund)}</span></div>
      <div><span className={"sf-status sf-status--" + (refund.status === "succeeded" ? "paid" : "payment_under_review")}>{refundStatusLabel(refund)}</span>
        <span className="sf-muted">{refund.reference}{refund.status === "succeeded" && refund.settledAt ? " · " + day(refund.settledAt) : ""}
          {refund.status === "succeeded" && refund.destination === "bank_transfer" && refund.providerReference ? " · UTR " + refund.providerReference : ""}</span></div>
    </article>)}
  </section>;
}
