import { redirect } from "next/navigation";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { RowActions, ViewAction } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { returnReasonLabels } from "@/lib/order/order-labels";
import type { OrderReturn } from "@/lib/order/types";
import { hrefWith, param, type ListParams } from "@/lib/staff/list";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { returnStatus } from "@/lib/staff/status";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Returns" };
const base = "/staff/returns";
const tabs: [string, string][] = [["requested", "Requested"], ["approved", "Approved"], ["picked_up", "Picked up"], ["closed", "Closed"]];

/** Returns requested within 7 days of delivery, by stage. Open one to approve, mark picked up or inspect. */
export default async function StaffReturnsPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  await requireStaffPage("orders.view");
  const params = await searchParams;
  if (param(params, "state")) redirect(hrefWith(base, params, { state: undefined, tab: param(params, "state") === "requested" ? undefined : param(params, "state") }));
  const tab = tabs.some(([t]) => t === param(params, "tab")) ? param(params, "tab") : "requested";
  const query = param(params, "query");
  const [rows, summary] = await Promise.all([
    fetchPageData<OrderReturn[]>(`/staff-api/returns?state=${tab}&query=${encodeURIComponent(query)}`, true),
    fetchPageData<Record<string, number>>("/staff-api/returns/summary", true),
  ]);
  return <>
    <PageHeader title="Returns" meta="Customers can ask to return items within 7 days of delivery. Palace arranges and pays for the pickup." />
    <Tabs label="Return stage" param="tab" params={params} basePath={base} tabs={tabs.map(([value, label]) => ({ value, label, count: summary[value] }))} />
    <div className="ws-card ws-list">
      <FilterBar basePath={base} params={params} keep={["tab"]} search={{ param: "query", placeholder: "Search KP-RET, KP-ORD or KP-CUS number, or name" }} />
      <DataTable caption="Returns" rows={rows} rowKey={(r) => r.reference} params={params} basePath={base}
        empty={<EmptyState filtered={!!query} clearHref={hrefWith(base, params, { query: undefined })} title={query ? "No returns match" : "Nothing here"}
          text={query ? undefined : "No returns are at this stage."} />}
        columns={[
          { key: "ref", header: "Return", primary: true, sort: (r) => r.requestedAt, cell: (r) => <PrimaryCell href={`${base}/${r.reference}`} title={r.reference} sub={when(r.requestedAt)} /> },
          { key: "order", header: "Order", cell: (r) => <>{r.orderNumber}<small>{r.customerName ?? r.customerReference}</small></> },
          { key: "items", header: "Items", hide: "md", cell: (r) => r.lines.map((l) => `${l.quantity} × ${l.sku}`).join(", ") },
          { key: "reason", header: "Reason", hide: "md", cell: (r) => returnReasonLabels[r.reason] },
          { key: "amount", header: "Amount", align: "end", sort: (r) => Number(r.amount), cell: (r) => formatPrice(r.amount) },
          { key: "status", header: "Status", cell: (r) => <StatusBadge status={returnStatus(r.status)} /> },
        ]}
        actions={(r) => <RowActions><ViewAction href={`${base}/${r.reference}`} name={r.reference} /></RowActions>} />
    </div>
  </>;
}
