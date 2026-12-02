import { redirect } from "next/navigation";
import { LatePaymentRefund } from "@/components/staff/refund-actions";
import { Card } from "@/components/workspace/card";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { RowActions, ViewAction } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import type { Refund } from "@/lib/order/types";
import { hrefWith, param, type ListParams } from "@/lib/staff/list";
import { paymentMethodLabels, refundDestinationLabels, refundSourceLabels } from "@/lib/staff/order-labels";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { refundStatus } from "@/lib/staff/status";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Refunds" };
const base = "/staff/refunds";
type LatePayment = { paymentReference: string; orderNumber: string; method: string; instrument: string; amount: string; refunded: string; settledAt?: string | null };
type Queue = { refunds: Refund[]; latePayments: LatePayment[]; testGatewayFailing: boolean };
const tabs: [string, string][] = [["pending", "Pending"], ["failed", "Failed"], ["done", "Done"], ["needed", "Refund needed"]];

/** Refunds by state, plus payments flagged Refund needed. Gateway and wallet refunds go out on their own; failed ones can be retried. */
export default async function StaffRefundsPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const member = await requireStaffPage("orders.view");
  const params = await searchParams;
  if (param(params, "state")) redirect(hrefWith(base, params, { state: undefined, tab: param(params, "state") === "pending" ? undefined : param(params, "state") }));
  const tab = tabs.some(([t]) => t === param(params, "tab")) ? param(params, "tab") : "pending";
  const query = param(params, "query");
  const [queue, summary] = await Promise.all([
    fetchPageData<Queue>(`/staff-api/refunds?state=${tab}&query=${encodeURIComponent(query)}`, true),
    fetchPageData<Record<string, number>>("/staff-api/refunds/summary", true),
  ]);
  const issue = can(member, "refunds.issue");
  return <>
    <Flash message={param(params, "done") === "created" ? "Refund created." : null} clear={["done"]} />
    <PageHeader title="Refunds" meta="Refunds go back to the original payment method. Failed gateway and wallet refunds can be retried; bank transfers are recorded by Accounts." />
    <Tabs label="Refund state" param="tab" params={params} basePath={base} tabs={tabs.map(([value, label]) => ({ value, label, count: summary[value] }))} />
    {tab === "needed" ? <Card title="Payments to refund" description="Payments that arrived after their order was already paid or closed. Refund what's left of each to the payer." flush>
      <DataTable caption="Payments needing a refund" rows={queue.latePayments} rowKey={(p) => p.paymentReference} params={params} basePath={base}
        empty={<EmptyState title="Nothing to refund" text="No late or duplicate payments are waiting." />}
        columns={[
          { key: "payment", header: "Payment", primary: true, cell: (p) => <PrimaryCell title={p.paymentReference} sub={p.settledAt ? "Settled " + when(p.settledAt) : undefined} /> },
          { key: "order", header: "Order", cell: (p) => <PrimaryCell href={"/staff/orders/" + p.orderNumber} title={p.orderNumber} /> },
          { key: "method", header: "Method", cell: (p) => <>{paymentMethodLabels[p.method] ?? p.method}<small>{p.instrument}</small></> },
          { key: "paid", header: "Paid", align: "end", cell: (p) => formatPrice(p.amount) },
          { key: "refunded", header: "Already refunded", align: "end", hide: "md", cell: (p) => formatPrice(p.refunded) },
        ]}
        actions={issue ? (p) => <LatePaymentRefund payment={p.paymentReference} amount={(Number(p.amount) - Number(p.refunded)).toFixed(2)} /> : undefined} />
    </Card> : <div className="ws-card ws-list">
      <FilterBar basePath={base} params={params} keep={["tab"]} search={{ param: "query", placeholder: "Search KP-REF, KP-ORD or KP-PAY number" }} />
      <DataTable caption="Refunds" rows={queue.refunds} rowKey={(r) => r.reference} params={params} basePath={base}
        empty={<EmptyState filtered={!!query} clearHref={hrefWith(base, params, { query: undefined })} title={query ? "No refunds match" : "Nothing here"}
          text={query ? undefined : tab === "failed" ? "No refunds have failed." : "No refunds are in this state."} />}
        columns={[
          { key: "ref", header: "Refund", primary: true, sort: (r) => r.createdAt, cell: (r) => <PrimaryCell href={`${base}/${r.reference}`} title={r.reference} sub={when(r.createdAt)} /> },
          { key: "order", header: "Order", cell: (r) => <>{r.orderNumber}<small>{refundSourceLabels[r.source]}{r.returnReference ? " · " + r.returnReference : ""}</small></> },
          { key: "to", header: "To", hide: "md", cell: (r) => <>{refundDestinationLabels[r.destination]}<small>{r.paymentReference} · {r.instrument}</small></> },
          { key: "amount", header: "Amount", align: "end", sort: (r) => Number(r.amount), cell: (r) => formatPrice(r.amount) },
          { key: "status", header: "Status", cell: (r) => <><StatusBadge status={refundStatus(r)} />{r.status === "failed" && r.failureReason && <small>{r.failureReason}</small>}</> },
        ]}
        actions={(r) => <RowActions><ViewAction href={`${base}/${r.reference}`} name={r.reference} /></RowActions>} />
    </div>}
  </>;
}
