import { redirect } from "next/navigation";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { RowActions, ViewAction } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { hrefWith, param, type ListParams } from "@/lib/staff/list";
import { paymentMethodLabels } from "@/lib/staff/order-labels";
import type { StaffOrderRow } from "@/lib/staff/order-types";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { orderStatus } from "@/lib/staff/status";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Orders" };
const base = "/staff/orders";
const tabs: [string, string][] = [["", "All"], ["ready", "Ready to release"], ["pack", "Ready to pack"], ["dispatch", "Ready to dispatch"],
  ["transit", "In transit"], ["problems", "Delivery problems"], ["delivered", "Delivered"], ["awaiting", "Awaiting payment"],
  ["review", "Payment under review"], ["refund", "Refund needed"], ["cancelled", "Cancelled"], ["closed", "Closed"]];

/** Every order, newest first, by stage of the order's life. Open an order to take its next step. */
export default async function StaffOrdersPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  await requireStaffPage("orders.view");
  const params = await searchParams;
  if (param(params, "stage")) redirect(hrefWith(base, params, { stage: undefined, tab: param(params, "stage") }));
  const tab = tabs.some(([t]) => t === param(params, "tab")) ? param(params, "tab") : "";
  const query = param(params, "query");
  const [rows, summary] = await Promise.all([
    fetchPageData<StaffOrderRow[]>(`/staff-api/orders?stage=${tab}&query=${encodeURIComponent(query)}`, true),
    fetchPageData<{ ready: number; pack: number; dispatch: number; problems: number }>("/staff-api/orders/summary", true),
  ]);
  const counts: Record<string, number> = { ready: summary.ready, pack: summary.pack, dispatch: summary.dispatch, problems: summary.problems };
  return <>
    <PageHeader title="Orders" meta="Paid orders move from release to packing, dispatch and delivery. Open an order to take its next step." />
    <Tabs label="Order stage" param="tab" params={params} basePath={base} tabs={tabs.map(([value, label]) => ({ value, label, count: counts[value] }))} />
    <div className="ws-card ws-list">
      <FilterBar basePath={base} params={params} keep={["tab"]} search={{ param: "query", placeholder: "Search KP-ORD or KP-CUS number, customer name or SKU" }} />
      <DataTable caption="Orders" rows={rows} rowKey={(o) => o.number} params={params} basePath={base}
        empty={<EmptyState filtered={!!query} clearHref={hrefWith(base, params, { query: undefined })} title={query ? "No orders match" : "Nothing here"}
          text={query ? "Try another order number, customer or SKU." : "No orders are at this stage right now."} />}
        columns={[
          { key: "number", header: "Order", primary: true, sort: (o) => o.number, cell: (o) => <PrimaryCell href={`${base}/${o.number}`} title={o.number} sub={when(o.placedAt)} /> },
          { key: "customer", header: "Customer", sort: (o) => o.customerName ?? "", cell: (o) => <>{o.customerName ?? "—"}<small>{o.customerReference} · {o.customerMobile}</small></> },
          { key: "items", header: "Items", align: "end", hide: "md", cell: (o) => o.itemCount },
          { key: "total", header: "Total", align: "end", sort: (o) => Number(o.amountPayable), cell: (o) => formatPrice(o.amountPayable) },
          { key: "method", header: "Payment", hide: "md", cell: (o) => o.paymentMethod ? paymentMethodLabels[o.paymentMethod] ?? o.paymentMethod : "—" },
          { key: "status", header: "Status", sort: (o) => orderStatus(o).label, cell: (o) => <span className="ws-badges">
            <StatusBadge status={orderStatus(o)} />{o.delayed && <StatusBadge tone="critical">Delayed</StatusBadge>}
            {o.refundNeeded && <StatusBadge tone="critical">Refund needed</StatusBadge>}</span> },
        ]}
        actions={(o) => <RowActions><ViewAction href={`${base}/${o.number}`} name={o.number} /></RowActions>} />
    </div>
  </>;
}
