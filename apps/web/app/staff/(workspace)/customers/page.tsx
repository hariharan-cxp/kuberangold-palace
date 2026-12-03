import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { RowActions, ViewAction } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import type { StaffCustomerRow } from "@/lib/staff/customer-types";
import { param, type ListParams } from "@/lib/staff/list";
import { formatPrice } from "@/lib/format/currency";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { linkStatuses } from "@/lib/staff/status";
import { day } from "@/lib/stock/stock-labels";

export const metadata = { title: "Customers" };
const base = "/staff/customers";
const tabs: [string, string][] = [["", "All"], ["linked", "Linked"], ["conflict", "Conflict"], ["retry_pending", "Retry pending"],
  ["no_match", "No match"], ["ineligible", "Ineligible"], ["not_checked", "Not checked"]];

/** Read-only: Palace customers and their KuberanGold link. Mobile numbers are masked; conflicts need staff review. */
export default async function StaffCustomersPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  await requireStaffPage("customers.view");
  const params = await searchParams;
  const q = param(params, "q"), status = param(params, "status");
  // The search runs in Palace across every customer; without one, the latest 200 are shown.
  const searched = await fetchPageData<StaffCustomerRow[]>("/staff-api/customers?status=&query=" + encodeURIComponent(q), true);
  const rows = searched.filter((c) => !status || c.status === status);
  return <>
    <PageHeader title="Customers" count={searched.length} meta={q ? "Search covers every customer." : "The latest 200 customers. Search to find anyone else. Mobile numbers are masked."} />
    <Tabs label="KuberanGold link" params={params} basePath={base} tabs={tabs.map(([value, label]) =>
      ({ value, label, count: value ? searched.filter((c) => c.status === value).length : searched.length }))} />
    <div className="ws-card ws-list">
      <FilterBar basePath={base} params={params} keep={["status"]} search={{ param: "q", placeholder: "Search KP-CUS number, name, email or last 3+ digits" }} />
      <DataTable caption="Customers" rows={rows} rowKey={(c) => c.customerId} params={params} basePath={base}
        empty={<EmptyState filtered={!!(q || status)} clearHref={base} title={q || status ? "No customers match" : "No customers yet"} />}
        columns={[
          { key: "name", header: "Customer", primary: true, sort: (c) => c.fullName ?? "", cell: (c) => <PrimaryCell href={`${base}/${c.reference}`} title={c.fullName || "No name yet"} sub={c.reference} /> },
          { key: "mobile", header: "Mobile", cell: (c) => <span className="ws-mono">{c.mobile}</span> },
          { key: "orders", header: "Orders", align: "end", sort: (c) => c.orderCount, cell: (c) => c.orderCount },
          { key: "spent", header: "Total spent", align: "end", sort: (c) => Number(c.totalSpent ?? 0), cell: (c) => Number(c.totalSpent ?? 0) ? formatPrice(c.totalSpent!) : "—" },
          { key: "last", header: "Last order", hide: "md", sort: (c) => c.lastOrderAt ?? "", cell: (c) => c.lastOrderAt ? day(c.lastOrderAt) : "—" },
          { key: "joined", header: "Joined", hide: "md", sort: (c) => c.joinedAt, cell: (c) => day(c.joinedAt) },
          { key: "link", header: "KuberanGold", cell: (c) => <StatusBadge status={linkStatuses[c.status] ?? { label: c.status, tone: "neutral" }} /> },
        ]}
        actions={(c) => <RowActions><ViewAction href={`${base}/${c.reference}`} name={c.fullName || c.reference} /></RowActions>} />
    </div>
  </>;
}
