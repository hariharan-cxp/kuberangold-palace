import Link from "next/link";
import { LatePaymentRefund, RefundActions } from "@/components/staff/refund-actions";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import type { Refund } from "@/lib/order/types";
import { staffSetTestRefundFailure } from "@/lib/staff/after-sales-actions";
import { paymentMethodLabels, refundDestinationLabels, refundSourceLabels } from "@/lib/staff/order-labels";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Refunds" };
type Queue = { refunds: Refund[]; latePayments: { paymentReference: string; orderNumber: string; method: string; instrument: string; amount: string; refunded: string;
  settledAt?: string | null }[]; testGatewayFailing: boolean };
const tabs: [string, string][] = [["pending", "Pending"], ["failed", "Failed"], ["done", "Done"], ["needed", "Refund needed"]];
const doneMessages: Record<string, string> = { retried: "Refund retried.", recorded: "Bank transfer recorded.", created: "Refund created." };

/** Refunds by state, plus Phase 3 payments flagged Refund needed. Gateway and wallet refunds go out on their own; failed ones can be retried. */
export default async function StaffRefundsPage({ searchParams }: { searchParams: Promise<{ state?: string; query?: string; done?: string }> }) {
  const member = await requireStaffPage("orders.view");
  const view = await searchParams;
  const state = tabs.some(([s]) => s === view.state) ? view.state! : "pending";
  const queue = await fetchPageData<Queue>(`/staff-api/refunds?state=${state}&query=${encodeURIComponent(view.query ?? "")}`, true);
  const issue = can(member, "refunds.issue");
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return <main className="palace-commerce page-width">
    <StaffNav />
    <h1>Refunds</h1>
    {view.done && doneMessages[view.done] && <p role="status">{doneMessages[view.done]}</p>}
    <nav className="palace-inline" aria-label="Refund states">
      {tabs.map(([value, label]) => <Link key={value} href={`?state=${value}`} aria-current={state === value ? "page" : undefined}>
        {label}{value === "needed" && queue.latePayments.length > 0 ? ` (${queue.latePayments.length})` : ""}</Link>)}
    </nav>
    {state === "needed" ? <>
      <p>Payments that arrived after their order was already paid or closed. Refund what&apos;s left of each to the payer.</p>
      {queue.latePayments.length === 0 ? <p>None.</p> : <div className="palace-table"><table>
        <thead><tr><th>Payment</th><th>Order</th><th>Method</th><th>Paid</th><th>Already refunded</th><th>Settled</th>{issue && <th />}</tr></thead>
        <tbody>{queue.latePayments.map((p) => <tr key={p.paymentReference}><td>{p.paymentReference}</td>
          <td><Link href={"/staff/orders/" + p.orderNumber}>{p.orderNumber}</Link></td><td>{paymentMethodLabels[p.method] ?? p.method}<br /><small>{p.instrument}</small></td>
          <td>{formatPrice(p.amount)}</td><td>{formatPrice(p.refunded)}</td><td>{p.settledAt ? when(p.settledAt) : "—"}</td>
          {issue && <td><LatePaymentRefund payment={p.paymentReference} /></td>}</tr>)}</tbody>
      </table></div>}
    </> : <>
      <form className="palace-filters" role="search">
        <input type="hidden" name="state" value={state} />
        <label>Search<input name="query" defaultValue={view.query} placeholder="KP-REF, KP-ORD or KP-PAY number" /></label>
        <button>Search</button>
      </form>
      {queue.refunds.length === 0 ? <p>No refunds here.</p> : <div className="palace-table"><table>
        <thead><tr><th>Refund</th><th>Created</th><th>Order</th><th>For</th><th>To</th><th>Amount</th><th>Status</th>{issue && <th />}</tr></thead>
        <tbody>{queue.refunds.map((r) => <tr key={r.reference}>
          <td>{r.reference}</td><td>{when(r.createdAt)}</td><td><Link href={"/staff/orders/" + r.orderNumber}>{r.orderNumber}</Link></td>
          <td>{refundSourceLabels[r.source]}{r.returnReference && <><br /><small><Link href={"/staff/returns/" + r.returnReference}>{r.returnReference}</Link></small></>}</td>
          <td>{refundDestinationLabels[r.destination]}<br /><small>{r.paymentReference} · {r.instrument}</small></td><td>{formatPrice(r.amount)}</td>
          <td>{r.status === "failed" ? <span className="palace-overdue">Failed</span> : r.status === "succeeded" ? "Refunded" : r.destination === "bank_transfer" ? "Transfer to send" : "Sending"}
            {r.providerReference && <><br /><small>{r.providerReference}</small></>}
            {r.status === "failed" && r.failureReason && <><br /><small>{r.failureReason} · {r.attempts} attempt{r.attempts === 1 ? "" : "s"}</small></>}
            {r.settledAt && <><br /><small>{when(r.settledAt)}</small></>}</td>
          {issue && <td><RefundActions refund={r} today={today} /></td>}
        </tr>)}</tbody>
      </table></div>}
    </>}
    {issue && <details className="palace-test-tools">
      <summary>Local test gateway</summary>
      <p>Gateway refunds are {queue.testGatewayFailing ? <strong>failing on purpose</strong> : "succeeding"}. Use this to rehearse retries.</p>
      <form action={staffSetTestRefundFailure}><input type="hidden" name="failing" value={String(!queue.testGatewayFailing)} />
        <button className="palace-secondary">{queue.testGatewayFailing ? "Let refunds succeed" : "Make refunds fail"}</button></form>
    </details>}
  </main>;
}
