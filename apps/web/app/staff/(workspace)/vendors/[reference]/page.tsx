import Link from "next/link";
import { Pencil } from "lucide-react";
import { ActiveSwitch } from "@/components/workspace/active-switch";
import { Card, DescriptionList, DetailLayout, Timeline } from "@/components/workspace/card";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import type { ListParams } from "@/lib/staff/list";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { activeStatus } from "@/lib/staff/status";
import { staffSetVendorActive } from "@/lib/stock/stock-actions";
import { day, when } from "@/lib/stock/stock-labels";
import type { StockReceiptSummary, Vendor, VendorEvent } from "@/lib/stock/types";

export const metadata = { title: "Vendor" };
const events: Record<VendorEvent["type"], string> = { created: "Added", updated: "Details changed", deactivated: "Deactivated", reactivated: "Reactivated" };
const saved: Record<string, string> = { added: "Vendor added.", updated: "Vendor saved." };

export default async function VendorPage({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<ListParams> }) {
  const member = await requireStaffPage("vendors.manage");
  const [{ reference }, query] = await Promise.all([params, searchParams]);
  const { vendor, events: history } = await fetchPageData<{ vendor: Vendor; events: VendorEvent[] }>("/staff-api/vendors/" + encodeURIComponent(reference), true);
  const receipts = can(member, "stock.receive") || can(member, "vendors.manage")
    ? (await fetchPageData<StockReceiptSummary[]>("/staff-api/stock-receipts?query=" + encodeURIComponent(vendor.name), true)).filter((r) => r.vendorReference === vendor.reference)
    : [];
  return <>
    <Flash message={saved[String(query.saved)]} clear={["saved"]} />
    <PageHeader title={vendor.name} badge={<StatusBadge status={activeStatus(vendor.active)} />} back={{ href: "/staff/vendors", label: "Vendors" }}
      meta={`${vendor.reference} · last changed ${when(vendor.updatedAt)}${vendor.updatedBy ? " by " + vendor.updatedBy : ""}`}
      actions={<Link className="ws-btn" href={`/staff/vendors/${vendor.reference}/edit`}><Pencil aria-hidden />Edit</Link>} />
    <DetailLayout
      main={<>
        <Card title="Details">
          <DescriptionList items={[
            ["Vendor name", vendor.name], ["GSTIN", vendor.gstin ? <span className="ws-mono">{vendor.gstin}</span> : "—"],
            ["Contact person", vendor.contactPerson ?? "—"], ["Phone", vendor.phone ?? "—"], ["Email", vendor.email ?? "—"], ["City", vendor.city ?? "—"],
            vendor.notes ? ["Notes", vendor.notes] : null,
          ]} />
        </Card>
        <Card title="Stock receipts" count={receipts.length} flush actions={can(member, "stock.receive") && vendor.active
          ? <Link className="ws-btn ws-btn--small" href="/staff/stock-receipts/new">Record receipt</Link> : undefined}>
          <DataTable caption="Stock receipts from this vendor" rows={receipts} rowKey={(r) => r.reference} params={query} basePath={`/staff/vendors/${vendor.reference}`}
            empty={<EmptyState title="No receipts yet" text="Stock received from this vendor will be listed here." />}
            columns={[
              { key: "ref", header: "Receipt", primary: true, cell: (r) => <PrimaryCell href={"/staff/stock-receipts/" + r.reference} title={r.reference} sub={"Invoice " + r.supplierReference} /> },
              { key: "received", header: "Received", cell: (r) => day(r.receivedOn) },
              { key: "units", header: "Units", align: "end", cell: (r) => r.totalQuantity },
            ]} />
        </Card>
      </>}
      side={<>
        <Card title="Status">
          <div className="ws-row" style={{ justifyContent: "space-between" }}>
            <StatusBadge status={activeStatus(vendor.active)} />
            <ActiveSwitch active={vendor.active} name={vendor.name} action={staffSetVendorActive} fields={{ reference: vendor.reference, name: vendor.name }}
              offMessage="A deactivated vendor can't be chosen for new stock receipts. Past receipts keep this vendor." />
          </div>
          <p className="ws-muted" style={{ marginBottom: 0 }}>{vendor.active ? "Can be chosen for new stock receipts." : "Hidden from new stock receipts. Past receipts are unchanged."}</p>
        </Card>
        <Card title="Activity">
          <Timeline items={history.slice().reverse().map((e) => ({ title: events[e.type], meta: `${when(e.createdAt)} · ${e.staffEmail}` }))} />
        </Card>
      </>} />
  </>;
}
