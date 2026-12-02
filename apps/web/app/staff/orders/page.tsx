import Link from "next/link";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { orderStatusLabels } from "@/lib/order/order-labels";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { paymentMethodLabels, staffFulfilmentLabels } from "@/lib/staff/order-labels";
import type { StaffOrderRow } from "@/lib/staff/order-types";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Orders" };
const stages: [string, string][] = [["", "All"], ["ready", "Ready to release"], ["pack", "Ready to pack"], ["dispatch", "Ready to dispatch"],
  ["transit", "In transit"], ["problems", "Delivery problems"], ["delivered", "Delivered"], ["awaiting", "Awaiting payment"],
  ["review", "Payment under review"], ["cancelled", "Cancelled"], ["closed", "Closed"], ["refund", "Refund needed"]];

/** Every order, newest first, with paid orders waiting for release on top. */
export default async function StaffOrdersPage({ searchParams }: { searchParams: Promise<{ stage?: string; query?: string }> }) {
  await requireStaffPage("orders.view");
  const view = await searchParams;
  const stage = stages.some(([s]) => s === view.stage) ? view.stage! : "";
  const rows = await fetchPageData<StaffOrderRow[]>(`/staff-api/orders?stage=${stage}&query=${encodeURIComponent(view.query ?? "")}`, true);
  return <main className="palace-commerce page-width">
    <StaffNav />
    <h1>Orders</h1>
    <nav className="palace-inline" aria-label="Filter orders">
      {stages.map(([value, label]) => <Link key={value} href={value ? `?stage=${value}` : "?"} aria-current={stage === value ? "page" : undefined}>{label}</Link>)}
    </nav>
    <form className="palace-filters" role="search">
      <input type="hidden" name="stage" value={stage} />
      <label>Search<input name="query" defaultValue={view.query} placeholder="KP-ORD or KP-CUS number, name or SKU" /></label>
      <button>Search</button>
    </form>
    {rows.length === 0 ? <p>No orders match.</p> : <div className="palace-table"><table>
      <thead><tr><th>Order</th><th>Placed</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.number}>
        <td><Link href={"/staff/orders/" + r.number}>{r.number}</Link></td>
        <td>{when(r.placedAt)}</td>
        <td>{r.customerName ?? "—"}<br /><small>{r.customerReference} · {r.customerMobile}</small></td>
        <td>{r.itemCount}</td><td>{formatPrice(r.amountPayable)}</td>
        <td>{r.paymentMethod ? paymentMethodLabels[r.paymentMethod] ?? r.paymentMethod : "—"}</td>
        <td>{r.status === "paid" ? (r.fulfilmentStatus ? staffFulfilmentLabels[r.fulfilmentStatus] : <strong>Ready to release</strong>) : orderStatusLabels[r.status]}
          {r.delayed && <><br /><span className="palace-overdue">Delayed</span></>}
          {r.refundNeeded && <><br /><span className="palace-overdue">Refund needed</span></>}</td>
      </tr>)}</tbody>
    </table></div>}
  </main>;
}
