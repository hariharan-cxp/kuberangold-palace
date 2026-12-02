import Link from "next/link";
import { DeliveryUpdateForm } from "@/components/staff/delivery-update-form";
import { DispatchOrderForm } from "@/components/staff/dispatch-order-form";
import { PackOrderForm } from "@/components/staff/pack-order-form";
import { ReleaseOrderForm } from "@/components/staff/release-order-form";
import { StaffCancelOrderForm } from "@/components/staff/staff-cancel-order-form";
import { StaffNav } from "@/components/staff/staff-nav";
import { addressTypeLabels } from "@/lib/account/types";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { orderStatusLabels, returnReasonLabels, returnStatusLabels } from "@/lib/order/order-labels";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { orderEventLabels, paymentMethodLabels, paymentStatusLabels, refundDestinationLabels, refundSourceLabels, staffFulfilmentLabels } from "@/lib/staff/order-labels";
import type { StaffOrderDetail } from "@/lib/staff/order-types";
import { movementLabels, signed, when } from "@/lib/stock/stock-labels";
import type { StockMovementKind } from "@/lib/stock/types";

export const metadata = { title: "Order" };
const india = (offsetDays: number) => new Date(Date.now() + offsetDays * 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const doneMessages: Record<string, string> = { packed: "Marked packed.", dispatched: "Dispatched. The tax invoice is issued.", updated: "Delivery status updated.",
  cancelled: "Order cancelled. The refund has started." };

/** One order's full history for staff, with the next permitted step: release, pack, dispatch, delivery updates or cancel. */
export default async function StaffOrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ released?: string; done?: string }> }) {
  const member = await requireStaffPage("orders.view");
  const [{ number }, view] = await Promise.all([params, searchParams]);
  const { order, customer, payments, stock, release, history, packing, shipmentEvents, delayed } =
    await fetchPageData<StaffOrderDetail>("/staff-api/orders/" + encodeURIComponent(number), true);
  const ship = order.shippingAddress, bill = order.billingAddress;
  const fulfilment = order.fulfilmentStatus;
  const paid = payments.find((p) => p.status === "succeeded" && !p.needsRefund);
  const headline = order.status === "paid" ? (fulfilment ? staffFulfilmentLabels[fulfilment] : "Payment confirmed, ready to release") : orderStatusLabels[order.status];
  const fulfil = can(member, "orders.fulfil");
  return <main className="palace-commerce page-width">
    <StaffNav />
    <p><Link href="/staff/orders">All orders</Link></p>
    <h1>{order.number} <small>{headline}</small> {delayed && <span className="palace-overdue">Delayed</span>}</h1>
    {view.released && <p role="status">Released for packing.</p>}
    {view.done && doneMessages[view.done] && <p role="status">{doneMessages[view.done]}</p>}

    {order.status === "paid" && !release && (can(member, "orders.release") ? <ReleaseOrderForm number={order.number} />
      : <p>Ready to release. Ask someone with Release permission.</p>)}
    {release && <p>Released by {release.by} on {when(release.at)}{release.note ? <> · {release.note}</> : null}</p>}
    {order.status === "paid" && fulfilment === "packing" && (fulfil ? <PackOrderForm order={order} /> : <p>Waiting to be packed.</p>)}
    {order.status === "paid" && fulfilment === "packed" && (fulfil ? <DispatchOrderForm number={order.number} today={india(0)} latest={india(30)} /> : <p>Packed, waiting to be dispatched.</p>)}
    {order.status === "paid" && fulfilment && ["dispatched", "in_transit", "out_for_delivery", "delivery_failed"].includes(fulfilment) && fulfil
      && <DeliveryUpdateForm key={fulfilment} number={order.number} status={fulfilment} />}
    {order.cancellable && paid && can(member, "orders.cancel") && <StaffCancelOrderForm number={order.number} amount={paid.amount}
      destination={paid.method === "wallet" ? "a credit to the customer's KuberanGold Wallet" : paid.method === "manual" ? "bank transfer (Accounts record it in Refunds)" : "the payment gateway"} />}

    <dl className="palace-facts">
      <div><dt>Placed</dt><dd>{when(order.placedAt)}</dd></div>
      <div><dt>Customer</dt><dd>{customer.name ?? "—"}<br /><small>{customer.reference} · {customer.mobile}</small></dd></div>
      <div><dt>Total</dt><dd><strong>{formatPrice(order.amountPayable)}</strong><br /><small>Items {formatPrice(order.itemTotal)} · Delivery {formatPrice(order.deliveryFee)}</small></dd></div>
      <div><dt>Ship to ({addressTypeLabels[ship.addressType ?? "home"]})</dt><dd>{ship.fullName}<br /><small>{ship.line1}, {ship.line2}, {ship.city}, {ship.state} {ship.pin}</small></dd></div>
      <div><dt>Bill to</dt><dd>{bill.fullName}<br /><small>{bill.line1}, {bill.line2}, {bill.city}, {bill.state} {bill.pin}</small></dd></div>
      {order.cancelledAt && <div><dt>Cancelled</dt><dd>{when(order.cancelledAt)}</dd></div>}
    </dl>

    <h2>Items</h2>
    <div className="palace-table"><table>
      <thead><tr><th>SKU</th><th>Product</th><th>Size</th><th>Qty</th><th>Unit price</th><th>Line total</th><th>HUID</th></tr></thead>
      <tbody>{order.lines.map((l) => <tr key={l.sku}><td>{l.sku}</td><td>{l.name}</td><td>{l.size}</td>
        <td>{l.quantity}</td><td>{formatPrice(l.unitPrice)}</td><td>{formatPrice(l.lineTotal)}</td><td>{packing.huids[l.sku]?.join(", ") || "—"}</td></tr>)}</tbody>
    </table></div>
    {packing.packedAt && <p>Packed by {packing.packedBy} on {when(packing.packedAt)}</p>}

    {order.shipment && <>
      <h2>Shipment</h2>
      <dl className="palace-facts">
        <div><dt>Reference</dt><dd>{order.shipment.reference}</dd></div>
        <div><dt>Carrier</dt><dd>{order.shipment.carrier}<br /><small>AWB {order.shipment.trackingNumber}</small></dd></div>
        <div><dt>Expected by</dt><dd>{order.shipment.expectedBy}{delayed && <> <span className="palace-overdue">Delayed</span></>}</dd></div>
        <div><dt>Tracking</dt><dd>{order.shipment.trackingUrl ? <a href={order.shipment.trackingUrl} target="_blank" rel="noopener noreferrer">Carrier page</a> : "—"}</dd></div>
        {order.invoiceNumber && <div><dt>Invoice</dt><dd><Link href={`/staff/orders/${order.number}/invoice`}>{order.invoiceNumber}</Link></dd></div>}
      </dl>
      <div className="palace-table"><table>
        <thead><tr><th>When</th><th>Status</th><th>Customer sees</th><th>Staff note</th><th>By</th></tr></thead>
        <tbody>{shipmentEvents.map((e, i) => <tr key={i}><td>{when(e.createdAt)}</td><td>{staffFulfilmentLabels[e.status] ?? e.status}</td>
          <td>{e.customerDetail}</td><td>{e.staffNote ?? ""}</td><td>{e.actor}</td></tr>)}</tbody>
      </table></div>
    </>}

    <h2>Payments</h2>
    {payments.length === 0 ? <p>No payment attempts.</p> : <div className="palace-table"><table>
      <thead><tr><th>Reference</th><th>Started</th><th>Method</th><th>Status</th><th>Amount</th><th>Details</th></tr></thead>
      <tbody>{payments.map((p) => <tr key={p.reference}>
        <td>{p.reference}</td><td>{when(p.createdAt)}</td><td>{paymentMethodLabels[p.method] ?? p.method}<br /><small>{p.instrument}</small>
          {p.method === "wallet" && p.providerReference && <><br /><small>KuberanGold transaction {p.providerReference}</small></>}</td>
        <td>{paymentStatusLabels[p.status] ?? p.status}{p.needsRefund && <><br /><span className="palace-overdue">Refund needed</span></>}</td>
        <td>{formatPrice(p.amount)}</td>
        <td>{p.failureReason}{p.decision && <>{p.decision === "approved" ? "Approved" : "Rejected"} by {p.decidedBy}: {p.decisionReason}</>}</td>
      </tr>)}</tbody>
    </table></div>}

    {order.refunds.length > 0 && <>
      <h2>Refunds</h2>
      <div className="palace-table"><table>
        <thead><tr><th>Reference</th><th>Created</th><th>For</th><th>To</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>{order.refunds.map((r) => <tr key={r.reference}>
          <td><Link href={"/staff/refunds?query=" + r.reference + "&state=" + (r.status === "succeeded" ? "done" : r.status)}>{r.reference}</Link></td>
          <td>{when(r.createdAt)}</td><td>{refundSourceLabels[r.source]}<br /><small>{r.reason}</small></td>
          <td>{refundDestinationLabels[r.destination]}<br /><small>{r.paymentReference}</small></td><td>{formatPrice(r.amount)}</td>
          <td>{r.status === "failed" ? <span className="palace-overdue">Failed</span> : r.status === "succeeded" ? "Refunded" : "Pending"}
            {r.providerReference && <><br /><small>{r.providerReference}</small></>}{r.failureReason && r.status === "failed" && <><br /><small>{r.failureReason}</small></>}</td>
        </tr>)}</tbody>
      </table></div>
    </>}

    {order.returns.length > 0 && <>
      <h2>Returns</h2>
      <div className="palace-table"><table>
        <thead><tr><th>Return</th><th>Requested</th><th>Items</th><th>Reason</th><th>Status</th></tr></thead>
        <tbody>{order.returns.map((r) => <tr key={r.reference}><td><Link href={"/staff/returns/" + r.reference}>{r.reference}</Link></td><td>{when(r.requestedAt)}</td>
          <td>{r.lines.map((l) => `${l.quantity} × ${l.sku}`).join(", ")}</td><td>{returnReasonLabels[r.reason]}</td><td>{returnStatusLabels[r.status]}</td></tr>)}</tbody>
      </table></div>
    </>}

    <h2>Stock movements</h2>
    {stock.length === 0 ? <p>None.</p> : <div className="palace-table"><table>
      <thead><tr><th>When</th><th>SKU</th><th>Change</th><th>Stock after</th><th>Kind</th><th>By</th></tr></thead>
      <tbody>{stock.map((m, i) => <tr key={i}><td>{when(m.createdAt)}</td><td>{m.sku}</td>
        <td className={m.change < 0 ? "palace-negative" : undefined}>{signed(m.change)}</td><td>{m.stockAfter}</td>
        <td>{movementLabels[m.kind as StockMovementKind] ?? m.kind}</td><td>{m.actor}</td></tr>)}</tbody>
    </table></div>}

    <h2>History</h2>
    <div className="palace-table"><table>
      <thead><tr><th>When</th><th>Event</th><th>Detail</th><th>By</th></tr></thead>
      <tbody>{history.map((e, i) => <tr key={i}><td>{when(e.createdAt)}</td><td>{orderEventLabels[e.type] ?? e.type}</td><td>{e.detail}</td><td>{e.actor}</td></tr>)}</tbody>
    </table></div>
  </main>;
}
