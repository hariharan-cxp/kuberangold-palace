import Link from "next/link";
import { ClipboardList, FileText, ImageOff } from "lucide-react";
import { OrderNoteForm } from "@/components/staff/order-note-form";
import { DeliveryUpdateForm } from "@/components/staff/delivery-update-form";
import { FulfilmentProgress } from "@/components/staff/fulfilment-progress";
import { DispatchOrderForm } from "@/components/staff/dispatch-order-form";
import { PackOrderForm } from "@/components/staff/pack-order-form";
import { ReleaseOrderForm } from "@/components/staff/release-order-form";
import { StaffCancelOrderForm } from "@/components/staff/staff-cancel-order-form";
import { Card, DescriptionList, DetailLayout, Note, Timeline } from "@/components/workspace/card";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { addressTypeLabels } from "@/lib/account/types";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { returnReasonLabels } from "@/lib/order/order-labels";
import type { CustomerAddress } from "@/lib/account/types";
import { indiaToday } from "@/lib/staff/list";
import { orderEventLabels, paymentMethodLabels, refundDestinationLabels, refundSourceLabels, staffFulfilmentLabels } from "@/lib/staff/order-labels";
import type { StaffOrderDetail } from "@/lib/staff/order-types";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { orderStatus, paymentStatus, refundStatus, returnStatus } from "@/lib/staff/status";
import { movementLabels, signed, when } from "@/lib/stock/stock-labels";
import type { StockMovementKind } from "@/lib/stock/types";

export const metadata = { title: "Order" };
const doneMessages: Record<string, string> = { released: "Released for packing.", packed: "Marked packed.", dispatched: "Dispatched. The tax invoice is issued.",
  updated: "Delivery status updated.", cancelled: "Order cancelled. The refund has started." };
const address = (a: CustomerAddress) => <>{a.fullName}<small>{[a.line1, a.line2, a.city, `${a.state} ${a.pin}`].filter(Boolean).join(", ")}</small></>;

/** One order: the next step for staff at the top, then items, shipment, payments, refunds, returns, stock and history. */
export default async function StaffOrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ done?: string; released?: string }> }) {
  const member = await requireStaffPage("orders.view");
  const [{ number }, view] = await Promise.all([params, searchParams]);
  const { order, customer, payments, stock, release, history, packing, shipmentEvents, delayed, notes = [] } =
    await fetchPageData<StaffOrderDetail>("/staff-api/orders/" + encodeURIComponent(number), true);
  const fulfilment = order.fulfilmentStatus;
  const paid = payments.find((p) => p.status === "succeeded" && !p.needsRefund);
  const fulfil = can(member, "orders.fulfil");
  const base = "/staff/orders/" + order.number;
  type Line = (typeof order.lines)[number];
  type Payment = (typeof payments)[number];
  type Refund = (typeof order.refunds)[number];
  type Return = (typeof order.returns)[number];
  type Movement = (typeof stock)[number];

  const next = order.status !== "paid" ? null
    : !release ? { title: "Release for packing", body: can(member, "orders.release") ? <ReleaseOrderForm number={order.number} /> : <Note>Payment is confirmed. Someone with Release permission hands it to packing.</Note> }
    : fulfilment === "packing" ? { title: "Pack the order", body: fulfil ? <PackOrderForm order={order} /> : <Note>Waiting for the store team to pack it.</Note> }
    : fulfilment === "packed" ? { title: "Dispatch", body: fulfil ? <DispatchOrderForm number={order.number} today={indiaToday()} latest={indiaToday(30)} /> : <Note>Packed and waiting for dispatch.</Note> }
    : fulfilment && ["dispatched", "in_transit", "out_for_delivery", "delivery_failed"].includes(fulfilment) && fulfil
      ? { title: "Delivery update", body: <DeliveryUpdateForm key={fulfilment} number={order.number} status={fulfilment} /> }
    : null;

  return <>
    <Flash message={doneMessages[view.done ?? ""] ?? (view.released ? doneMessages.released : null)} clear={["done", "released"]} />
    <PageHeader title={order.number} back={{ href: "/staff/orders", label: "Orders" }}
      badge={<span className="ws-badges"><StatusBadge status={orderStatus(order)} />{delayed && <StatusBadge tone="critical">Delayed</StatusBadge>}</span>}
      meta={`Placed ${when(order.placedAt)} · ${customer.name ?? customer.reference}`}
      actions={<>{order.status === "paid" && <Link className="ws-btn" href={base + "/packing-slip"}><ClipboardList aria-hidden />Packing slip</Link>}
        {order.invoiceNumber && <Link className="ws-btn" href={base + "/invoice"}><FileText aria-hidden />Invoice {order.invoiceNumber}</Link>}</>} />
    <DetailLayout
      main={<>
        {next && <Card title={next.title} next><div className="ws-stack">
          <FulfilmentProgress fulfilment={fulfilment} releasedAt={release?.at} packedAt={packing.packedAt} events={shipmentEvents} />
          {next.body}
        </div></Card>}
        <Card title="Items" count={order.lines.length} flush>
          <DataTable caption="Items" rows={order.lines} rowKey={(l: Line) => l.sku} params={{}} basePath={base} paginate={false}
            columns={[
              { key: "product", header: "Product", primary: true, cell: (l: Line) => <PrimaryCell href={"/staff/stock/" + encodeURIComponent(l.sku)} title={l.name} sub={`${l.sku} · size ${l.size}`}
                thumb={<span className="ws-thumb">{l.image ? <img src={l.image} alt="" /> : <ImageOff aria-hidden />}</span>} /> },
              { key: "qty", header: "Qty", align: "end", cell: (l: Line) => l.quantity },
              { key: "unit", header: "Unit price", align: "end", hide: "md", cell: (l: Line) => formatPrice(l.unitPrice) },
              { key: "total", header: "Line total", align: "end", cell: (l: Line) => formatPrice(l.lineTotal) },
              { key: "huid", header: "HUID", cell: (l: Line) => packing.huids[l.sku]?.length ? <span className="ws-mono">{packing.huids[l.sku]!.join(", ")}</span> : "—" },
            ]}
            footer={<tfoot>
              <tr><th colSpan={2}>Items</th><th className="ws-hide-md" /><th data-align="end">{formatPrice(order.itemTotal)}</th><th /></tr>
              <tr><th colSpan={2}>Delivery</th><th className="ws-hide-md" /><th data-align="end">{formatPrice(order.deliveryFee)}</th><th /></tr>
              <tr><th colSpan={2}>Total</th><th className="ws-hide-md" /><th data-align="end">{formatPrice(order.amountPayable)}</th><th /></tr>
            </tfoot>} />
        </Card>
        {order.shipment && <Card title="Shipment" description={order.shipment.reference}>
          <div className="ws-stack">
            <DescriptionList items={[
              ["Carrier", order.shipment.carrier, "AWB " + order.shipment.trackingNumber],
              ["Expected by", <>{order.shipment.expectedBy} {delayed && <StatusBadge tone="critical">Delayed</StatusBadge>}</>],
              ["Tracking", order.shipment.trackingUrl ? <a className="ws-link" href={order.shipment.trackingUrl} target="_blank" rel="noopener noreferrer">Carrier page</a> : "—"],
              ["Dispatched", when(order.shipment.dispatchedAt)],
            ]} />
            <Timeline items={shipmentEvents.slice().reverse().map((e) => ({ title: staffFulfilmentLabels[e.status] ?? e.status,
              detail: [e.customerDetail, e.staffNote && "Staff note: " + e.staffNote].filter(Boolean).join(" · "), meta: `${when(e.createdAt)} · ${e.actor}` }))} />
          </div>
        </Card>}
        <Card title="Payments" count={payments.length} flush>
          <DataTable caption="Payments" rows={payments} rowKey={(p: Payment) => p.reference} params={{}} basePath={base} paginate={false}
            empty={<p className="ws-muted" style={{ padding: 20, margin: 0 }}>No payment attempts.</p>}
            columns={[
              { key: "ref", header: "Payment", primary: true, cell: (p: Payment) => <PrimaryCell href={p.method === "manual" ? "/staff/payments/" + p.reference : undefined}
                title={p.reference} sub={when(p.createdAt)} /> },
              { key: "method", header: "Method", cell: (p: Payment) => <>{paymentMethodLabels[p.method] ?? p.method}<small>{p.instrument}{p.method === "wallet" && p.providerReference ? " · KuberanGold " + p.providerReference : ""}</small></> },
              { key: "amount", header: "Amount", align: "end", cell: (p: Payment) => formatPrice(p.amount) },
              { key: "status", header: "Status", cell: (p: Payment) => <span className="ws-badges"><StatusBadge status={paymentStatus(p.status)} />
                {p.needsRefund && <StatusBadge tone="critical">Refund needed</StatusBadge>}</span> },
              { key: "detail", header: "Detail", hide: "md", cell: (p: Payment) => p.failureReason ?? (p.decision ? `${p.decision === "approved" ? "Approved" : "Rejected"} by ${p.decidedBy}: ${p.decisionReason}` : "") },
            ]} />
        </Card>
        {order.refunds.length > 0 && <Card title="Refunds" count={order.refunds.length} flush>
          <DataTable caption="Refunds" rows={order.refunds} rowKey={(r: Refund) => r.reference} params={{}} basePath={base} paginate={false}
            columns={[
              { key: "ref", header: "Refund", primary: true, cell: (r: Refund) => <PrimaryCell href={"/staff/refunds/" + r.reference} title={r.reference} sub={refundSourceLabels[r.source]} /> },
              { key: "to", header: "To", cell: (r: Refund) => refundDestinationLabels[r.destination] },
              { key: "amount", header: "Amount", align: "end", cell: (r: Refund) => formatPrice(r.amount) },
              { key: "status", header: "Status", cell: (r: Refund) => <StatusBadge status={refundStatus(r)} /> },
            ]} />
        </Card>}
        {order.returns.length > 0 && <Card title="Returns" count={order.returns.length} flush>
          <DataTable caption="Returns" rows={order.returns} rowKey={(r: Return) => r.reference} params={{}} basePath={base} paginate={false}
            columns={[
              { key: "ref", header: "Return", primary: true, cell: (r: Return) => <PrimaryCell href={"/staff/returns/" + r.reference} title={r.reference} sub={when(r.requestedAt)} /> },
              { key: "items", header: "Items", cell: (r: Return) => r.lines.map((l) => `${l.quantity} × ${l.sku}`).join(", ") },
              { key: "reason", header: "Reason", hide: "md", cell: (r: Return) => returnReasonLabels[r.reason] },
              { key: "status", header: "Status", cell: (r: Return) => <StatusBadge status={returnStatus(r.status)} /> },
            ]} />
        </Card>}
        <Card title="Stock movements" count={stock.length} flush>
          <DataTable caption="Stock movements" rows={stock.map((m, i) => ({ ...m, i }))} rowKey={(m: Movement & { i: number }) => String(m.i)} params={{}} basePath={base} paginate={false}
            empty={<p className="ws-muted" style={{ padding: 20, margin: 0 }}>None.</p>}
            columns={[
              { key: "kind", header: "Movement", primary: true, cell: (m: Movement) => <><strong>{movementLabels[m.kind as StockMovementKind] ?? m.kind}</strong><small>{when(m.createdAt)}</small></> },
              { key: "sku", header: "SKU", cell: (m: Movement) => <span className="ws-mono">{m.sku}</span> },
              { key: "change", header: "Change", align: "end", cell: (m: Movement) => <span className={m.change < 0 ? "ws-negative" : undefined}>{signed(m.change)}</span> },
              { key: "after", header: "Stock after", align: "end", hide: "md", cell: (m: Movement) => m.stockAfter },
              { key: "by", header: "By", hide: "md", cell: (m: Movement) => m.actor },
            ]} />
        </Card>
      </>}
      side={<>
        <Card title="Summary">
          <DescriptionList single items={[
            ["Total", <strong key="t">{formatPrice(order.amountPayable)}</strong>, `Items ${formatPrice(order.itemTotal)} · Delivery ${formatPrice(order.deliveryFee)}`],
            ["Paid by", paid ? paymentMethodLabels[paid.method] ?? paid.method : "—", paid?.instrument],
            release && ["Released", when(release.at), `by ${release.by}${release.note ? " · " + release.note : ""}`],
            packing.packedAt && ["Packed", when(packing.packedAt), "by " + packing.packedBy],
            order.invoiceNumber && ["Invoice", <Link key="i" className="ws-link" href={base + "/invoice"}>{order.invoiceNumber}</Link>],
            order.cancelledAt && ["Cancelled", when(order.cancelledAt)],
          ]} />
        </Card>
        <Card title="Customer">
          <DescriptionList single items={[
            ["Name", can(member, "customers.view") ? <Link key="c" className="ws-link" href={"/staff/customers/" + customer.reference}>{customer.name ?? customer.reference}</Link> : customer.name ?? "—",
              `${customer.reference} · ${customer.mobile}`],
            ["Ship to", address(order.shippingAddress), undefined],
            ["Bill to", address(order.billingAddress)],
            ["Address type", addressTypeLabels[order.shippingAddress.addressType ?? "home"]],
          ]} />
          <p style={{ marginBottom: 0 }}><Link className="ws-link" href={"/staff/orders?query=" + customer.reference}>Other orders from this customer</Link></p>
        </Card>
        {order.cancellable && paid && can(member, "orders.cancel") && <Card title="Cancel order" description="Possible until the order is dispatched.">
          <StaffCancelOrderForm number={order.number} amount={paid.amount} destination={paid.method === "wallet" ? "a credit to the customer's KuberanGold Wallet"
            : paid.method === "manual" ? "bank transfer (Accounts record it in Refunds)" : "the payment gateway"} />
        </Card>}
        <Card title="Staff notes" count={notes.length} description="Private to staff. Printed on the packing slip.">
          <div className="ws-stack">
            {notes.length > 0 && <ul className="ws-notes">{notes.map((n, i) => <li key={i}><p>{n.body}</p><small>{when(n.createdAt)} · {n.authorName ?? n.author}</small></li>)}</ul>}
            <OrderNoteForm number={order.number} />
          </div>
        </Card>
        <Card title="History">
          <Timeline items={history.slice().reverse().map((e) => ({ title: orderEventLabels[e.type] ?? e.type, detail: e.detail, meta: `${when(e.createdAt)} · ${e.actor}` }))} />
        </Card>
      </>} />
  </>;
}
