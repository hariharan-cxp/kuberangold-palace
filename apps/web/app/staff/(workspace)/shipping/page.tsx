import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { pinLabel, pinSlug } from "@/lib/shipping/pin-labels";
import { ActiveSwitch } from "@/components/workspace/active-switch";
import { BulkBar } from "@/components/workspace/bulk";
import { Note } from "@/components/workspace/card";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { EditAction, RowActions, ViewAction } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import type { DeliveryPin } from "@/lib/shipping/types";
import { matches, param, type ListParams } from "@/lib/staff/list";
import { staffBulkPinActive, staffSetPinActive } from "@/lib/staff/shipping-actions";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { activeStatus } from "@/lib/staff/status";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Shipping" };
const base = "/staff/shipping";
const fee = (p: DeliveryPin) => Number(p.fee) === 0 ? "Free" : formatPrice(p.fee);

/** Delivery PIN codes and fees. Customers can check out only to an active PIN code, or under the * rule when it's active. */
export default async function StaffShippingPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  await requireStaffPage("shipping.manage");
  const params = await searchParams;
  if (param(params, "new")) redirect(base + "/new");
  if (param(params, "pin")) redirect(`${base}/${pinSlug(param(params, "pin"))}`);
  const pins = await fetchPageData<DeliveryPin[]>("/shipping/staff/pins?query=&status=", true);
  const q = param(params, "query"), status = param(params, "status");
  const searched = pins.filter((p) => matches(q, p.pin, p.pin === "*" ? "all other" : ""));
  const rows = searched.filter((p) => !status || (status === "active") === p.active);
  const fallback = pins.find((p) => p.pin === "*");
  return <>
    <PageHeader title="Shipping" count={pins.length} meta="Delivery PIN codes and fees. Customers can check out only to an active PIN code."
      actions={<Link className="ws-btn ws-btn--primary" href={base + "/new"}><Plus aria-hidden />Add PIN code</Link>} />
    <Note>{fallback ? fallback.active ? `Every PIN code not listed is delivered for ${fee(fallback)} (the * rule). An inactive PIN code below still blocks delivery there.`
      : "The * rule exists but is inactive, so only the active PIN codes below are served." : "No * rule: PIN codes not listed below can't be delivered to."}</Note>
    <div style={{ height: 16 }} />
    <Tabs label="PIN code status" params={params} basePath={base} tabs={[
      { value: "", label: "All", count: searched.length }, { value: "active", label: "Active", count: searched.filter((p) => p.active).length },
      { value: "inactive", label: "Inactive", count: searched.filter((p) => !p.active).length }]} />
    <div className="ws-card ws-list">
      <BulkBar form="pin-bulk" action={staffBulkPinActive} noun={["PIN code", "PIN codes"]}>
        <button className="ws-btn ws-btn--small" name="bulk" value="activate">Activate</button>
        <ConfirmSubmit label="Deactivate" title="Deactivate the selected PIN codes?" confirmLabel="Deactivate" name="bulk" value="deactivate"
          message="Customers can't check out to these PIN codes until they're activated again. Orders already placed aren't affected." />
      </BulkBar>
      <FilterBar basePath={base} params={params} keep={["status"]} search={{ param: "query", placeholder: "Search PIN code" }} />
      <DataTable caption="Delivery PIN codes" rows={rows} rowKey={(p) => p.pin} params={params} basePath={base} muted={(p) => !p.active}
        selection={{ form: "pin-bulk", name: "pin", label: "PIN codes" }}
        empty={q || status ? <EmptyState filtered clearHref={base} title="No PIN codes match" />
          : <EmptyState title="No PIN codes yet" text="Customers can't check out until you add one." action={{ href: base + "/new", label: "Add PIN code" }} />}
        columns={[
          { key: "pin", header: "PIN code", primary: true, sort: (p) => p.pin, cell: (p) => <PrimaryCell href={`${base}/${pinSlug(p.pin)}`} title={pinLabel(p.pin)}
            sub={p.pin === "*" ? "Fallback rule (*)" : undefined} /> },
          { key: "fee", header: "Delivery fee", align: "end", sort: (p) => Number(p.fee), cell: fee },
          { key: "status", header: "Status", cell: (p) => <StatusBadge status={activeStatus(p.active)} /> },
          { key: "changed", header: "Last changed", hide: "md", sort: (p) => p.updatedAt, cell: (p) => <>{when(p.updatedAt)}<small>{p.updatedBy}</small></> },
        ]}
        actions={(p) => <RowActions>
          <ViewAction href={`${base}/${pinSlug(p.pin)}`} name={pinLabel(p.pin)} />
          <EditAction href={`${base}/${pinSlug(p.pin)}/edit`} name={pinLabel(p.pin)} />
          <ActiveSwitch active={p.active} name={pinLabel(p.pin)} action={staffSetPinActive} fields={{ pin: p.pin }} askReason
            offMessage="Customers can't check out to this PIN code until it's activated again. Orders already placed aren't affected." />
        </RowActions>} />
    </div>
  </>;
}
