import Link from "next/link";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { returnReasonLabels, returnStatusLabels } from "@/lib/order/order-labels";
import type { OrderReturn } from "@/lib/order/types";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Returns" };
const tabs: [string, string][] = [["requested", "Requested"], ["approved", "Approved"], ["picked_up", "Picked up"], ["closed", "Closed"]];

/** Returns within 7 days of delivery, by stage. */
export default async function StaffReturnsPage({ searchParams }: { searchParams: Promise<{ state?: string; query?: string }> }) {
  await requireStaffPage("orders.view");
  const view = await searchParams;
  const state = tabs.some(([s]) => s === view.state) ? view.state! : "requested";
  const rows = await fetchPageData<OrderReturn[]>(`/staff-api/returns?state=${state}&query=${encodeURIComponent(view.query ?? "")}`, true);
  return <main className="palace-commerce page-width">
    <StaffNav />
    <h1>Returns</h1>
    <nav className="palace-inline" aria-label="Return stages">
      {tabs.map(([value, label]) => <Link key={value} href={`?state=${value}`} aria-current={state === value ? "page" : undefined}>{label}</Link>)}
    </nav>
    <form className="palace-filters" role="search">
      <input type="hidden" name="state" value={state} />
      <label>Search<input name="query" defaultValue={view.query} placeholder="KP-RET, KP-ORD or KP-CUS number, or name" /></label>
      <button>Search</button>
    </form>
    {rows.length === 0 ? <p>No returns here.</p> : <div className="palace-table"><table>
      <thead><tr><th>Return</th><th>Requested</th><th>Order</th><th>Customer</th><th>Items</th><th>Reason</th><th>Amount</th><th>Status</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.reference}>
        <td><Link href={"/staff/returns/" + r.reference}>{r.reference}</Link></td><td>{when(r.requestedAt)}</td>
        <td><Link href={"/staff/orders/" + r.orderNumber}>{r.orderNumber}</Link></td>
        <td>{r.customerName ?? "—"}<br /><small>{r.customerReference}</small></td>
        <td>{r.lines.map((l) => `${l.quantity} × ${l.sku}`).join(", ")}</td><td>{returnReasonLabels[r.reason]}</td><td>{formatPrice(r.amount)}</td>
        <td>{returnStatusLabels[r.status]}</td>
      </tr>)}</tbody>
    </table></div>}
  </main>;
}
