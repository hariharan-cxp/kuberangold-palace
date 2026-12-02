import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { ActiveSwitch } from "@/components/workspace/active-switch";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { EditAction, RowActions, ViewAction } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import { param, type ListParams } from "@/lib/staff/list";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { activeStatus } from "@/lib/staff/status";
import { staffSetVendorActive } from "@/lib/stock/stock-actions";
import type { Vendor } from "@/lib/stock/types";

export const metadata = { title: "Vendors" };
const base = "/staff/vendors";

/** Suppliers Palace buys stock from. Vendors are deactivated, never deleted, so past receipts keep their source. */
export default async function StaffVendorsPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  await requireStaffPage("vendors.manage");
  const params = await searchParams;
  if (param(params, "vendor")) redirect(`${base}/${encodeURIComponent(param(params, "vendor"))}`);
  if (param(params, "new")) redirect(`${base}/new`);
  const query = param(params, "query"), status = param(params, "status");
  const all = await fetchPageData<Vendor[]>(`/staff-api/vendors?query=${encodeURIComponent(query)}&status=`, true);
  const rows = all.filter((v) => !status || (status === "active") === v.active);
  return <>
    <PageHeader title="Vendors" count={all.length} meta="Suppliers you buy stock from. Choose one when you record a stock receipt."
      actions={<Link className="ws-btn ws-btn--primary" href={`${base}/new`}><Plus aria-hidden />Add vendor</Link>} />
    <Tabs label="Vendor status" params={params} basePath={base} tabs={[
      { value: "", label: "All", count: all.length }, { value: "active", label: "Active", count: all.filter((v) => v.active).length },
      { value: "inactive", label: "Inactive", count: all.filter((v) => !v.active).length }]} />
    <div className="ws-card ws-list">
      <FilterBar basePath={base} params={params} keep={["status"]} search={{ param: "query", placeholder: "Search name, KP-VEN number, GSTIN or city" }} />
      <DataTable caption="Vendors" rows={rows} rowKey={(v) => v.reference} params={params} basePath={base} muted={(v) => !v.active}
        empty={query || status ? <EmptyState filtered title="No vendors match" text="Try another name or reference, or clear the filters." clearHref={base} />
          : <EmptyState title="No vendors yet" text="Add the suppliers you buy stock from, then record stock receipts against them." action={{ href: `${base}/new`, label: "Add vendor" }} />}
        columns={[
          { key: "name", header: "Vendor", primary: true, sort: (v) => v.name, cell: (v) => <PrimaryCell href={`${base}/${v.reference}`} title={v.name} sub={v.reference} /> },
          { key: "gstin", header: "GSTIN", hide: "md", cell: (v) => v.gstin ? <span className="ws-mono">{v.gstin}</span> : "—" },
          { key: "contact", header: "Contact", cell: (v) => <>{v.contactPerson ?? "—"}{v.phone && <small>{v.phone}</small>}</> },
          { key: "city", header: "City", sort: (v) => v.city ?? "", hide: "md", cell: (v) => v.city ?? "—" },
          { key: "receipts", header: "Receipts", align: "end", sort: (v) => v.receiptCount, cell: (v) => v.receiptCount },
          { key: "status", header: "Status", sort: (v) => (v.active ? 0 : 1), cell: (v) => <StatusBadge status={activeStatus(v.active)} /> },
        ]}
        actions={(v) => <RowActions>
          <ViewAction href={`${base}/${v.reference}`} name={v.name} />
          <EditAction href={`${base}/${v.reference}/edit`} name={v.name} />
          <ActiveSwitch active={v.active} name={v.name} action={staffSetVendorActive} fields={{ reference: v.reference, name: v.name }}
            offMessage="A deactivated vendor can't be chosen for new stock receipts. Past receipts keep this vendor." />
        </RowActions>} />
    </div>
  </>;
}
