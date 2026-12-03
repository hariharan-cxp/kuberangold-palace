import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronDown, Download, ImageOff, PackageCheck } from "lucide-react";
import { PrintSlipsButton } from "@/components/staff/print-slips-button";
import { BulkBar } from "@/components/workspace/bulk";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { RowActions, ViewAction } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { hrefWith, indiaToday, param, type ListParams } from "@/lib/staff/list";
import { staffReleaseOrders } from "@/lib/staff/order-actions";
import { paymentMethodLabels } from "@/lib/staff/order-labels";
import type { StaffOrderRow } from "@/lib/staff/order-types";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { orderStatus } from "@/lib/staff/status";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Orders" };
const base = "/staff/orders";
const LIMIT = 200;
/** The daily queues, always visible with counts. */
const todo: [string, string][] = [["", "All"], ["ready", "Ready to release"], ["pack", "Ready to pack"], ["dispatch", "Ready to dispatch"], ["problems", "Delivery problems"]];
/** Every other stage, under More. */
const more: [string, string][] = [["transit", "In transit"], ["delivered", "Delivered"], ["awaiting", "Awaiting payment"], ["review", "Payment under review"],
  ["refund", "Refund needed"], ["cancelled", "Cancelled"], ["closed", "Closed"]];
const periods = [{ value: "today", label: "Today" }, { value: "7d", label: "Last 7 days" }, { value: "30d", label: "Last 30 days" },
  { value: "month", label: "This month" }, { value: "lastmonth", label: "Last month" }];
const methods = Object.entries(paymentMethodLabels).map(([value, label]) => ({ value, label }));

/** The India dates a period covers. Explicit from/to (as linked from the Sales report) win over a period. */
function range(params: ListParams): { from?: string; to?: string } {
  const from = param(params, "from"), to = param(params, "to"), date = /^\d{4}-\d{2}-\d{2}$/;
  if (date.test(from) || date.test(to)) return { from: date.test(from) ? from : undefined, to: date.test(to) ? to : undefined };
  const today = indiaToday();
  switch (param(params, "period")) {
    case "today": return { from: today, to: today };
    case "7d": return { from: indiaToday(-6), to: today };
    case "30d": return { from: indiaToday(-29), to: today };
    case "month": return { from: today.slice(0, 8) + "01", to: today };
    case "lastmonth": {
      const first = new Date(today.slice(0, 8) + "01T00:00:00Z");
      const end = new Date(first.getTime() - 864e5);
      return { from: end.toISOString().slice(0, 8) + "01", to: end.toISOString().slice(0, 10) };
    }
    default: return {};
  }
}
const shortDate = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * Every order, by stage of its life: the daily queues as tabs, other stages under More. Filters for when it was placed and how
 * it was paid; Export CSV downloads the same list. On Ready to release, tick orders to release them together; on Ready to
 * pack, tick them to print packing slips.
 */
export default async function StaffOrdersPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const member = await requireStaffPage("orders.view");
  const params = await searchParams;
  if (param(params, "stage")) redirect(hrefWith(base, params, { stage: undefined, tab: param(params, "stage") }));
  const tab = [...todo, ...more].some(([t]) => t === param(params, "tab")) ? param(params, "tab") : "";
  const query = param(params, "query"), method = param(params, "method");
  const { from, to } = range(params);
  const filter = new URLSearchParams({ stage: tab, query, method, limit: String(LIMIT) });
  if (from) filter.set("from", from);
  if (to) filter.set("to", to);
  const [rows, summary] = await Promise.all([
    fetchPageData<StaffOrderRow[]>("/staff-api/orders?" + filter, true),
    fetchPageData<{ ready: number; pack: number; dispatch: number; problems: number }>("/staff-api/orders/summary", true),
  ]);
  const counts: Record<string, number> = { ready: summary.ready, pack: summary.pack, dispatch: summary.dispatch, problems: summary.problems };
  const moreCurrent = more.find(([value]) => value === tab);
  const exportHref = "/staff/orders/export?" + new URLSearchParams(Object.entries({ tab, query, method, from: from ?? "", to: to ?? "" }).filter(([, v]) => v));
  const custom = !!(param(params, "from") || param(params, "to"));
  const filtered = !!(query || method || from || to);
  const bulk = tab === "ready" && can(member, "orders.release") ? "release" : tab === "pack" ? "slips" : null;
  return <>
    <PageHeader title="Orders" meta="Paid orders move from release to packing, dispatch and delivery. Open an order to take its next step."
      actions={<a className="ws-btn" href={exportHref}><Download aria-hidden />Export CSV</a>} />
    <div className="ws-tabs-row">
      <Tabs label="Order stage" param="tab" params={params} basePath={base} tabs={todo.map(([value, label]) => ({ value, label, count: counts[value] }))} />
      <details className={"ws-more-tabs" + (moreCurrent ? " is-current" : "")}>
        <summary>{moreCurrent ? moreCurrent[1] : "More stages"}<ChevronDown aria-hidden /></summary>
        <div className="ws-more-menu">{more.map(([value, label]) => <Link key={value} href={hrefWith(base, params, { tab: value })}
          aria-current={tab === value ? "page" : undefined}>{label}</Link>)}</div>
      </details>
    </div>
    <div className="ws-card ws-list">
      {bulk === "release" && <BulkBar form="order-bulk" action={staffReleaseOrders} noun={["order", "orders"]}>
        <ConfirmSubmit variant="primary" tone="primary" label={<><PackageCheck aria-hidden />Release for packing</>} title="Release the selected orders?"
          confirmLabel="Release" message="Each paid order goes to the packing queue. Any that can't be released are listed with the reason." />
      </BulkBar>}
      {bulk === "slips" && <BulkBar form="order-bulk" noun={["order", "orders"]}><PrintSlipsButton form="order-bulk" /></BulkBar>}
      <FilterBar basePath={base} params={params} keep={["tab", "from", "to"]} search={{ param: "query", placeholder: "Search KP-ORD or KP-CUS number, customer name or SKU" }}
        filters={[{ param: "period", label: "Placed", options: periods }, { param: "method", label: "Payment", options: methods }]} />
      {(custom || rows.length >= LIMIT) && <p className="ws-list-note">
        {custom && <>Placed {from ? shortDate(from) : "…"} – {to ? shortDate(to) : "today"} · <Link className="ws-link" href={hrefWith(base, params, { from: undefined, to: undefined })}>Clear dates</Link></>}
        {custom && rows.length >= LIMIT && " · "}
        {rows.length >= LIMIT && <>Showing the latest {LIMIT}. Narrow the dates or search to see older orders; Export CSV includes up to 5,000.</>}
      </p>}
      <DataTable caption="Orders" rows={rows} rowKey={(o) => o.number} params={params} basePath={base}
        selection={bulk ? { form: "order-bulk", name: "number", label: "orders" } : undefined}
        empty={<EmptyState filtered={filtered} clearHref={hrefWith(base, params, { query: undefined, method: undefined, period: undefined, from: undefined, to: undefined })}
          title={filtered ? "No orders match" : "Nothing here"} text={filtered ? "Try another search, date range or payment method." : "No orders are at this stage right now."} />}
        columns={[
          { key: "number", header: "Order", primary: true, sort: (o) => o.placedAt, cell: (o) => <PrimaryCell href={`${base}/${o.number}`} title={o.number} sub={when(o.placedAt)}
            thumb={<span className="ws-thumb">{o.image ? <img src={o.image} alt="" /> : <ImageOff aria-hidden />}</span>} /> },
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
