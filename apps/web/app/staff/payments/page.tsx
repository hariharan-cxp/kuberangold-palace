import Link from "next/link";
import { ManualPaymentDecision } from "@/components/staff/manual-payment-decision";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { ManualPaymentReview } from "@/lib/staff/payment-review-types";
import { day, when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Payments" };
const states: [string, string][] = [["awaiting", "Awaiting verification"], ["approved", "Approved"], ["rejected", "Rejected"], ["all", "All"]];

/**
 * Manual payments to check against the bank statement, oldest first. Waiting over 48 hours is flagged
 * overdue; the order stays held until someone decides.
 */
export default async function StaffPaymentsPage({ searchParams }: { searchParams: Promise<{ state?: string; query?: string; payment?: string; decided?: string }> }) {
  await requireStaffPage("payments.approve");
  const view = await searchParams;
  const state = states.some(([s]) => s === view.state) ? view.state! : "awaiting";
  const rows = await fetchPageData<ManualPaymentReview[]>(`/staff-api/payments?state=${state}&query=${encodeURIComponent(view.query ?? "")}`, true);
  const selected = view.payment ? await fetchPageData<ManualPaymentReview>("/staff-api/payments/" + encodeURIComponent(view.payment), true) : undefined;
  const keep = (extra: string) => `?state=${state}${view.query ? "&query=" + encodeURIComponent(view.query) : ""}${extra}`;
  return <main className="palace-commerce page-width">
    <StaffNav />
    <h1>Payments</h1>
    <p>Manual payments: check each UTR and amount against the bank statement, then approve or reject. Items stay reserved until you decide.</p>
    {view.decided && <p role="status">Payment {view.decided}. {view.decided === "approved" ? "The order is now Payment confirmed." : "The order is now Payment not received and its stock was released."}</p>}

    {selected && <section className="palace-stock-detail" aria-labelledby="payment-title">
      <h2 id="payment-title">{selected.paymentReference} <small>Order {selected.orderNumber}</small></h2>
      {selected.overdue && <p className="palace-overdue">Waiting more than 48 hours</p>}
      <dl className="palace-facts">
        <div><dt>UTR</dt><dd><code className="palace-utr">{selected.utr}</code></dd></div>
        <div><dt>Order total</dt><dd><strong>{formatPrice(selected.orderAmount)}</strong></dd></div>
        <div><dt>Customer says they paid</dt><dd className={selected.amountEntered === selected.orderAmount ? undefined : "palace-negative"}>{formatPrice(selected.amountEntered)}</dd></div>
        <div><dt>Paid on</dt><dd>{day(selected.paidOn)}</dd></div>
        <div><dt>Paid from</dt><dd>{selected.paidFrom ?? "—"}</dd></div>
        <div><dt>Customer</dt><dd>{selected.customerName ?? "—"}<br /><small>{selected.customerReference} · {selected.customerMobile}</small></dd></div>
        <div><dt>Submitted</dt><dd>{when(selected.submittedAt)}</dd></div>
      </dl>
      {selected.decision ? <p>{selected.decision === "approved" ? "Approved" : "Rejected"} by {selected.decidedBy} on {when(selected.decidedAt!)}
        {selected.amountReceived ? <> · received {formatPrice(selected.amountReceived)}</> : null}<br />{selected.decisionReason}</p>
        : <ManualPaymentDecision key={selected.paymentReference} review={selected} />}
      <p><Link href={keep("")}>Close</Link></p>
    </section>}

    <nav className="palace-inline" aria-label="Filter payments">
      {states.map(([value, label]) => <Link key={value} href={`?state=${value}`} aria-current={state === value ? "page" : undefined}>{label}</Link>)}
    </nav>
    <form className="palace-filters" role="search">
      <input type="hidden" name="state" value={state} />
      <label>Search<input name="query" defaultValue={view.query} placeholder="UTR, KP-ORD, KP-PAY or KP-CUS number" /></label>
      <button>Search</button>
    </form>
    {rows.length === 0 ? <p>{state === "awaiting" ? "Nothing waiting for verification." : "No payments match."}</p> : <div className="palace-table"><table>
      <thead><tr><th>Submitted</th><th>UTR</th><th>Order</th><th>Customer</th><th>Order total</th><th>Paid (customer)</th><th>Status</th><th></th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.paymentReference} aria-current={r.paymentReference === selected?.paymentReference ? "true" : undefined}>
        <td>{when(r.submittedAt)}{r.overdue && <><br /><span className="palace-overdue">Overdue</span></>}</td>
        <td><code className="palace-utr">{r.utr}</code></td><td>{r.orderNumber}<br /><small>{r.paymentReference}</small></td>
        <td>{r.customerName ?? "—"}<br /><small>{r.customerReference}</small></td>
        <td>{formatPrice(r.orderAmount)}</td>
        <td className={r.amountEntered === r.orderAmount ? undefined : "palace-negative"}>{formatPrice(r.amountEntered)}</td>
        <td>{r.decision === "approved" ? "Approved" : r.decision === "rejected" ? "Rejected" : "Awaiting verification"}</td>
        <td><Link href={keep("&payment=" + r.paymentReference)}>{r.decision ? "View" : "Review"}</Link></td>
      </tr>)}</tbody>
    </table></div>}
  </main>;
}
