import Link from "next/link";
import { ReturnActions } from "@/components/staff/return-actions";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { returnReasonLabels, returnStatusLabels } from "@/lib/order/order-labels";
import type { OrderReturn } from "@/lib/order/types";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Return" };
const doneMessages: Record<string, string> = { approve: "Return approved.", reject: "Return rejected.", "picked-up": "Marked picked up.",
  inspected: "Inspection saved. The credit note is issued and the refund has started." };

/** One return: items, reason, progress and the next step for staff with returns.manage. */
export default async function StaffReturnPage({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<{ done?: string }> }) {
  const member = await requireStaffPage("orders.view");
  const [{ reference }, view] = await Promise.all([params, searchParams]);
  const ret = await fetchPageData<OrderReturn>("/staff-api/returns/" + encodeURIComponent(reference), true);
  return <main className="palace-commerce page-width">
    <StaffNav />
    <p><Link href="/staff/returns">All returns</Link></p>
    <h1>{ret.reference} <small>{returnStatusLabels[ret.status]}</small></h1>
    {view.done && doneMessages[view.done] && <p role="status">{doneMessages[view.done]}</p>}
    <dl className="palace-facts">
      <div><dt>Order</dt><dd><Link href={"/staff/orders/" + ret.orderNumber}>{ret.orderNumber}</Link></dd></div>
      <div><dt>Customer</dt><dd>{ret.customerName ?? "—"}<br /><small>{ret.customerReference}</small></dd></div>
      <div><dt>Requested</dt><dd>{when(ret.requestedAt)}</dd></div>
      <div><dt>Reason</dt><dd>{returnReasonLabels[ret.reason]}{ret.note && <><br /><small>{ret.note}</small></>}</dd></div>
      <div><dt>Refund for items</dt><dd>{formatPrice(ret.amount)}</dd></div>
      {ret.decidedAt && <div><dt>{ret.status === "rejected" ? "Rejected" : "Approved"}</dt><dd>{when(ret.decidedAt)}<br /><small>{ret.decidedBy}</small>
        {ret.rejectionReason && <><br /><small>{ret.rejectionReason}</small></>}</dd></div>}
      {ret.pickedUpAt && <div><dt>Picked up</dt><dd>{when(ret.pickedUpAt)}</dd></div>}
      {ret.receivedAt && <div><dt>Inspected</dt><dd>{when(ret.receivedAt)}<br /><small>{ret.inspectedBy}</small></dd></div>}
      {ret.creditNoteNumber && <div><dt>Credit note</dt><dd><Link href={`/staff/orders/${ret.orderNumber}/invoice`}>{ret.creditNoteNumber}</Link></dd></div>}
      {ret.refundReference && <div><dt>Refund</dt><dd><Link href={`/staff/refunds?query=${ret.refundReference}&state=${ret.refundStatus === "succeeded" ? "done" : ret.refundStatus}`}>
        {ret.refundReference}</Link><br /><small>{ret.refundStatus === "succeeded" ? "Refunded" : ret.refundStatus === "failed" ? "Failed" : "Pending"}</small></dd></div>}
    </dl>
    <h2>Items</h2>
    <div className="palace-table"><table>
      <thead><tr><th>SKU</th><th>Product</th><th>Size</th><th>Qty</th><th>Unit price</th><th>Decision</th></tr></thead>
      <tbody>{ret.lines.map((l) => <tr key={l.sku}><td>{l.sku}</td><td>{l.name}</td><td>{l.size}</td><td>{l.quantity}</td><td>{formatPrice(l.unitPrice)}</td>
        <td>{l.disposition === "restock" ? "Restocked" : l.disposition === "write_off" ? <>Written off<br /><small>{l.dispositionReason}</small></> : "—"}</td></tr>)}</tbody>
    </table></div>
    {can(member, "returns.manage") ? <ReturnActions ret={ret} />
      : ["requested", "approved", "picked_up"].includes(ret.status) && <p>Waiting for someone with Returns permission.</p>}
  </main>;
}
