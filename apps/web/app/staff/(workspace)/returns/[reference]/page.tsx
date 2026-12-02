import Link from "next/link";
import { ReturnActions } from "@/components/staff/return-actions";
import { Card, DescriptionList, DetailLayout, Note, Timeline } from "@/components/workspace/card";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { returnReasonLabels } from "@/lib/order/order-labels";
import type { OrderReturn } from "@/lib/order/types";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { refundStatus, returnStatus } from "@/lib/staff/status";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Return" };
const doneMessages: Record<string, string> = { approve: "Return approved.", reject: "Return rejected.", "picked-up": "Marked picked up.",
  inspected: "Inspection saved. The credit note is issued and the refund has started." };
const stepTitles: Record<string, string> = { requested: "Approve or reject", approved: "Waiting for pickup", picked_up: "Receive and inspect" };

/** One return: the next step at the top, then items, details and progress. */
export default async function StaffReturnPage({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<{ done?: string }> }) {
  const member = await requireStaffPage("orders.view");
  const [{ reference }, view] = await Promise.all([params, searchParams]);
  const ret = await fetchPageData<OrderReturn>("/staff-api/returns/" + encodeURIComponent(reference), true);
  type Line = OrderReturn["lines"][number];
  const open = ["requested", "approved", "picked_up"].includes(ret.status);
  const progress = [
    { title: "Requested", detail: returnReasonLabels[ret.reason] + (ret.note ? " · " + ret.note : ""), meta: when(ret.requestedAt) },
    ret.decidedAt && { title: ret.status === "rejected" ? "Rejected" : "Approved", detail: ret.rejectionReason ?? undefined, meta: `${when(ret.decidedAt)} · ${ret.decidedBy}` },
    ret.pickedUpAt && { title: "Picked up", meta: when(ret.pickedUpAt) },
    ret.receivedAt && { title: "Received and inspected", meta: `${when(ret.receivedAt)} · ${ret.inspectedBy}` },
  ].filter((x): x is { title: string; detail?: string; meta: string } => !!x).reverse();
  return <>
    <Flash message={doneMessages[view.done ?? ""]} clear={["done"]} />
    <PageHeader title={ret.reference} back={{ href: "/staff/returns", label: "Returns" }} badge={<StatusBadge status={returnStatus(ret.status)} />}
      meta={`Order ${ret.orderNumber} · requested ${when(ret.requestedAt)}`} />
    <DetailLayout
      main={<>
        {open && <Card title={stepTitles[ret.status]!} next>
          {can(member, "returns.manage") ? <ReturnActions ret={ret} /> : <Note>Waiting for someone with Returns permission.</Note>}
        </Card>}
        <Card title="Items" count={ret.lines.length} flush>
          <DataTable caption="Items being returned" rows={ret.lines} rowKey={(l: Line) => l.sku} params={{}} basePath={"/staff/returns/" + ret.reference} paginate={false}
            columns={[
              { key: "product", header: "Product", primary: true, cell: (l: Line) => <PrimaryCell title={l.name} sub={`${l.sku} · size ${l.size}`} /> },
              { key: "qty", header: "Qty", align: "end", cell: (l: Line) => l.quantity },
              { key: "price", header: "Unit price", align: "end", cell: (l: Line) => formatPrice(l.unitPrice) },
              { key: "decision", header: "Decision", cell: (l: Line) => l.disposition === "restock" ? <StatusBadge tone="success">Restocked</StatusBadge>
                : l.disposition === "write_off" ? <><StatusBadge tone="critical">Written off</StatusBadge><small>{l.dispositionReason}</small></> : "—" },
            ]} />
        </Card>
      </>}
      side={<>
        <Card title="Details">
          <DescriptionList single items={[
            ["Order", <Link key="o" className="ws-link" href={"/staff/orders/" + ret.orderNumber}>{ret.orderNumber}</Link>],
            ["Customer", ret.customerName ?? "—", ret.customerReference ?? undefined],
            ["Reason", returnReasonLabels[ret.reason], ret.note ?? undefined],
            ["Refund for items", <strong key="a">{formatPrice(ret.amount)}</strong>],
            ret.creditNoteNumber && ["Credit note", <Link key="c" className="ws-link" href={`/staff/orders/${ret.orderNumber}/invoice`}>{ret.creditNoteNumber}</Link>],
            ret.refundReference && ["Refund", <Link key="r" className="ws-link" href={"/staff/refunds/" + ret.refundReference}>{ret.refundReference}</Link>,
              ret.refundStatus ? refundStatus({ status: ret.refundStatus, destination: "gateway" }).label : undefined],
          ]} />
        </Card>
        <Card title="Progress"><Timeline items={progress} /></Card>
      </>} />
  </>;
}
