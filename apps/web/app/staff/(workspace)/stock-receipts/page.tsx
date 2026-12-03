import Link from "next/link";
import { Plus } from "lucide-react";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { RowActions, ViewAction } from "@/components/workspace/row-actions";
import { fetchPageData } from "@/lib/api/palace-api";
import { param, type ListParams } from "@/lib/staff/list";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { day } from "@/lib/stock/stock-labels";
import type { StockReceiptSummary } from "@/lib/stock/types";

export const metadata = { title: "Stock receipts" };
const base = "/staff/stock-receipts";

/** Goods received from vendors (KP-GRN). Receipts are records: they're never edited, only corrected with an adjustment. */
export default async function StaffStockReceiptsPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const member = await requireStaffPage("stock.receive", "vendors.manage");
  const params = await searchParams;
  const query = param(params, "query");
  const receipts = await fetchPageData<StockReceiptSummary[]>("/staff-api/stock-receipts?query=" + encodeURIComponent(query), true);
  const create = can(member, "stock.receive");
  return <>
    <PageHeader title="Stock receipts" count={receipts.length} meta="Goods received from vendors. A saved receipt can't be changed; fix a mistake with a stock adjustment."
      actions={create && <Link className="ws-btn ws-btn--primary" href={base + "/new"}><Plus aria-hidden />Record stock receipt</Link>} />
    <div className="ws-card ws-list">
      <FilterBar basePath={base} params={params} search={{ param: "query", placeholder: "Search KP-GRN number, vendor, invoice no. or SKU" }} />
      <DataTable caption="Stock receipts" rows={receipts} rowKey={(r) => r.reference} params={params} basePath={base}
        empty={query ? <EmptyState filtered clearHref={base} title="No receipts match" text="Try another reference, vendor or SKU." />
          : <EmptyState title="No stock receipts yet" text="Record what arrives from your vendors to add it to stock." action={create ? { href: base + "/new", label: "Record stock receipt" } : undefined} />}
        columns={[
          { key: "ref", header: "Receipt", primary: true, sort: (r) => r.reference, cell: (r) => <PrimaryCell href={`${base}/${r.reference}`} title={r.reference} sub={"Invoice " + r.supplierReference} /> },
          { key: "vendor", header: "Vendor", sort: (r) => r.vendorName, cell: (r) => <>{r.vendorName}<small>{r.vendorReference}</small></> },
          { key: "received", header: "Received", sort: (r) => r.receivedOn, cell: (r) => day(r.receivedOn) },
          { key: "skus", header: "SKUs", align: "end", hide: "md", sort: (r) => r.lineCount, cell: (r) => r.lineCount },
          { key: "units", header: "Units", align: "end", sort: (r) => r.totalQuantity, cell: (r) => r.totalQuantity },
          { key: "by", header: "Recorded by", hide: "md", cell: (r) => r.createdByName || r.createdBy },
        ]}
        actions={(r) => <RowActions><ViewAction href={`${base}/${r.reference}`} name={r.reference} /></RowActions>} />
    </div>
  </>;
}
