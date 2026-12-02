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
import type { ManualPaymentReview } from "@/lib/staff/payment-review-types";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { paymentDecision } from "@/lib/staff/status";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Payments" };
const base = "/staff/payments";
const tabs: [string, string][] = [["awaiting", "Awaiting verification"], ["approved", "Approved"], ["rejected", "Rejected"], ["all", "All"]];

/** Manual payments to check against the bank statement, oldest first. Over 48 hours waiting is overdue; the order stays held until decided. */
export default async function StaffPaymentsPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  await requireStaffPage("payments.approve");
  const params = await searchParams;
  if (param(params, "payment")) redirect(`${base}/${encodeURIComponent(param(params, "payment"))}`);
  if (param(params, "state")) redirect(hrefWith(base, params, { state: undefined, tab: param(params, "state") === "awaiting" ? undefined : param(params, "state") }));
  const tab = tabs.some(([t]) => t === param(params, "tab")) ? param(params, "tab") : "awaiting";
  const query = param(params, "query");
  const [rows, summary] = await Promise.all([
    fetchPageData<ManualPaymentReview[]>(`/staff-api/payments?state=${tab}&query=${encodeURIComponent(query)}`, true),
    fetchPageData<{ awaiting: number }>("/staff-api/payments/summary", true),
  ]);
  return <>
    <PageHeader title="Payments" meta="Manual payments: check each UTR and amount against the bank statement, then approve or reject. Items stay reserved until you decide." />
    <Tabs label="Payment status" param="tab" params={params} basePath={base} tabs={tabs.map(([value, label]) => ({ value, label, count: value === "awaiting" ? summary.awaiting : undefined }))} />
    <div className="ws-card ws-list">
      <FilterBar basePath={base} params={params} keep={["tab"]} search={{ param: "query", placeholder: "Search UTR, KP-PAY, KP-ORD or KP-CUS number" }} />
      <DataTable caption="Manual payments" rows={rows} rowKey={(r) => r.paymentReference} params={params} basePath={base}
        empty={<EmptyState filtered={!!query} clearHref={hrefWith(base, params, { query: undefined })} title={query ? "No payments match" : tab === "awaiting" ? "All caught up" : "Nothing here"}
          text={query ? "Try another UTR or reference." : tab === "awaiting" ? "No Manual payments are waiting for verification." : undefined} />}
        columns={[
          { key: "ref", header: "Payment", primary: true, sort: (r) => r.submittedAt, cell: (r) => <PrimaryCell href={`${base}/${r.paymentReference}`} title={r.paymentReference} sub={"Submitted " + when(r.submittedAt)} /> },
          { key: "order", header: "Order", cell: (r) => <>{r.orderNumber}<small>{r.customerName ?? r.customerReference}</small></> },
          { key: "utr", header: "UTR", hide: "md", cell: (r) => <span className="ws-mono">{r.utr}</span> },
          { key: "total", header: "Order total", align: "end", sort: (r) => Number(r.orderAmount), cell: (r) => formatPrice(r.orderAmount) },
          { key: "paid", header: "Customer paid", align: "end", cell: (r) => <span className={r.amountEntered === r.orderAmount ? undefined : "ws-negative"}>{formatPrice(r.amountEntered)}</span> },
          { key: "status", header: "Status", cell: (r) => <span className="ws-badges"><StatusBadge status={paymentDecision(r.decision)} />{r.overdue && !r.decision && <StatusBadge tone="critical">Overdue</StatusBadge>}</span> },
        ]}
        actions={(r) => <RowActions><ViewAction href={`${base}/${r.paymentReference}`} name={r.paymentReference} /></RowActions>} />
    </div>
  </>;
}
