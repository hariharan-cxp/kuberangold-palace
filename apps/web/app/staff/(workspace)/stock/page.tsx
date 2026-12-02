import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardList, SlidersHorizontal } from "lucide-react";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { RowActions, ViewAction } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import { param, type ListParams } from "@/lib/staff/list";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { productStatus, stockStatus } from "@/lib/staff/status";
import { when } from "@/lib/stock/stock-labels";
import type { StockLevel } from "@/lib/stock/types";

export const metadata = { title: "Stock" };
const base = "/staff/stock";
const levels: Record<string, (l: StockLevel) => boolean> = { out: (l) => l.stock === 0, low: (l) => l.stock > 0 && l.stock <= 2, in: (l) => l.stock > 2 };

/** Stock on hand per SKU. Stock goes up with receipts and otherwise changes only through adjustments with a reason. */
export default async function StaffStockPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const member = await requireStaffPage("stock.adjust", "stock.receive", "catalog.manage");
  const params = await searchParams;
  if (param(params, "sku")) redirect(`${base}/${encodeURIComponent(param(params, "sku"))}`);
  const query = param(params, "query"), level = param(params, "level"), listing = param(params, "listing");
  const fetched = await fetchPageData<StockLevel[]>("/staff-api/stock?query=" + encodeURIComponent(query), true);
  // Product status narrows the set first, so the level tabs count within it (Overview links to Out of stock, published only).
  const all = listing ? fetched.filter((l) => l.productStatus === listing) : fetched;
  const rows = levels[level] ? all.filter(levels[level]) : all;
  const adjust = can(member, "stock.adjust");
  return <>
    <PageHeader title="Stock" count={all.length} meta="Units on hand for every SKU. Every change is recorded with who made it and why."
      actions={can(member, "stock.receive") && <Link className="ws-btn ws-btn--primary" href="/staff/stock-receipts/new"><ClipboardList aria-hidden />Record stock receipt</Link>} />
    <Tabs label="Stock level" param="level" params={params} basePath={base} tabs={[
      { value: "", label: "All", count: all.length }, { value: "out", label: "Out of stock", count: all.filter(levels.out).length },
      { value: "low", label: "Low", count: all.filter(levels.low).length }, { value: "in", label: "In stock", count: all.filter(levels.in).length }]} />
    <div className="ws-card ws-list">
      <FilterBar basePath={base} params={params} keep={["level"]} search={{ param: "query", placeholder: "Search SKU or product name" }}
        filters={[{ param: "listing", label: "Product status", options: [{ value: "published", label: "Published" }, { value: "draft", label: "Draft" }] }]} />
      <DataTable caption="Stock levels" rows={rows} rowKey={(l) => l.sku} params={params} basePath={base}
        empty={<EmptyState filtered={!!(query || level || listing)} clearHref={base} title={query || level || listing ? "No SKUs match" : "No SKUs yet"}
          text={query || level || listing ? "Try another SKU, product name or filter." : "SKUs appear here when you add variants to a product."} />}
        columns={[
          { key: "product", header: "Product", primary: true, sort: (l) => l.productName, cell: (l) => <PrimaryCell href={`${base}/${encodeURIComponent(l.sku)}`}
            title={l.productName} sub={<><span className="ws-mono">{l.sku}</span>{l.size ? " · " + l.size : ""}</>} /> },
          { key: "listing", header: "Product status", hide: "md", cell: (l) => <StatusBadge status={productStatus(l.productStatus)} /> },
          { key: "stock", header: "In stock", align: "end", sort: (l) => l.stock, cell: (l) => <strong className={l.stock === 0 ? "ws-negative" : undefined}>{l.stock}</strong> },
          { key: "level", header: "Level", cell: (l) => <StatusBadge status={stockStatus(l.stock)} /> },
          { key: "changed", header: "Last change", hide: "md", sort: (l) => l.lastMovementAt ?? "", cell: (l) => l.lastMovementAt ? when(l.lastMovementAt) : "—" },
        ]}
        actions={(l) => <RowActions>
          <ViewAction href={`${base}/${encodeURIComponent(l.sku)}`} name={l.sku} />
          {adjust && <Link className="ws-icon-btn" href={`${base}/${encodeURIComponent(l.sku)}/adjust`} aria-label={"Adjust stock of " + l.sku} data-tip="Adjust stock">
            <SlidersHorizontal aria-hidden /></Link>}
        </RowActions>} />
    </div>
  </>;
}
