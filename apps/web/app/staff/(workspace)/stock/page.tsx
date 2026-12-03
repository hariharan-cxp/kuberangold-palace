import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardList, ImageOff, PackagePlus, SlidersHorizontal } from "lucide-react";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { RowActions } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import { param, type ListParams } from "@/lib/staff/list";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { productStatus } from "@/lib/staff/status";
import { formatWholeRupees } from "@/lib/format/currency";
import { when } from "@/lib/stock/stock-labels";
import type { StockLevel } from "@/lib/stock/types";

export const metadata = { title: "Stock" };
const base = "/staff/stock";
const low = (l: StockLevel) => l.stock > 0 && l.stock <= (l.lowStockAt ?? 2);

/** One product's sizes together: its photo, every SKU's stock, the total and the worst level among its sizes. */
type ProductStock = { slug: string; name: string; status: string; image?: string | null; skus: StockLevel[]; units: number; out: number; low: number; lastChange: string };
const levels: Record<string, (p: ProductStock) => boolean> = { out: (p) => p.out > 0, low: (p) => p.low > 0, in: (p) => p.out === 0 && p.low === 0 };

/**
 * Stock on hand, one row per product with a chip for each size (its stock, coloured by level), so 145 SKUs read as products.
 * Above it: how many sizes are out or low, total units and, for staff who see costs, the stock's value at the latest receipt cost.
 * Stock goes up with receipts and otherwise changes only through adjustments with a reason.
 */
export default async function StaffStockPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const member = await requireStaffPage("stock.adjust", "stock.receive", "catalog.manage");
  const params = await searchParams;
  if (param(params, "sku")) redirect(`${base}/${encodeURIComponent(param(params, "sku"))}`);
  const query = param(params, "query"), level = param(params, "level"), listing = param(params, "listing");
  const fetched = await fetchPageData<StockLevel[]>("/staff-api/stock?query=" + encodeURIComponent(query), true);
  // Product status narrows the set first, so the level tabs count within it (Overview links to Low, published only).
  const skus = listing ? fetched.filter((l) => l.productStatus === listing) : fetched;
  const grouped = new Map<string, ProductStock>();
  for (const l of skus) {
    const p = grouped.get(l.productSlug) ?? { slug: l.productSlug, name: l.productName, status: l.productStatus, image: l.image, skus: [], units: 0, out: 0, low: 0, lastChange: "" };
    p.skus.push(l); p.units += l.stock; if (l.stock === 0) p.out++; if (low(l)) p.low++;
    if ((l.lastMovementAt ?? "") > p.lastChange) p.lastChange = l.lastMovementAt ?? "";
    grouped.set(l.productSlug, p);
  }
  const all = [...grouped.values()];
  const rows = levels[level] ? all.filter(levels[level]) : all;
  const adjust = can(member, "stock.adjust"), receive = can(member, "stock.receive"), seesCost = can(member, "vendors.cost.view");
  const costed = skus.filter((l) => l.lastUnitCost != null);
  const value = costed.reduce((sum, l) => sum + l.stock * Number(l.lastUnitCost), 0);
  return <>
    <PageHeader title="Stock" count={all.length} meta="Units on hand for every product and size. Every change is recorded with who made it and why."
      actions={receive && <Link className="ws-btn ws-btn--primary" href="/staff/stock-receipts/new"><ClipboardList aria-hidden />Record stock receipt</Link>} />
    <dl className="ws-ov-stats ws-stock-stats">
      <div className="ws-ov-stat"><dt>Sizes out of stock</dt><dd className={skus.some((l) => l.stock === 0) ? "ws-negative" : undefined}>{skus.filter((l) => l.stock === 0).length}</dd></div>
      <div className="ws-ov-stat"><dt>Sizes running low</dt><dd>{skus.filter(low).length}</dd></div>
      <div className="ws-ov-stat"><dt>Units on hand</dt><dd>{skus.reduce((sum, l) => sum + l.stock, 0).toLocaleString("en-IN")}</dd></div>
      {seesCost ? <div className="ws-ov-stat"><dt>Stock value at cost</dt><dd>{costed.length ? formatWholeRupees(value) : "—"}</dd>
        <small className="ws-muted">{costed.length === 0 ? "Appears once receipts record a cost per unit" : costed.length < skus.length ? `${skus.length - costed.length} sizes have no cost yet` : "From the latest receipt cost of each size"}</small></div>
        : <div className="ws-ov-stat"><dt>Products</dt><dd>{all.length}</dd></div>}
    </dl>
    <Tabs label="Stock level" param="level" params={params} basePath={base} tabs={[
      { value: "", label: "All", count: all.length }, { value: "out", label: "Out of stock", count: all.filter(levels.out).length },
      { value: "low", label: "Low", count: all.filter(levels.low).length }, { value: "in", label: "In stock", count: all.filter(levels.in).length }]} />
    <div className="ws-card ws-list">
      <FilterBar basePath={base} params={params} keep={["level"]} search={{ param: "query", placeholder: "Search product name or SKU" }}
        filters={[{ param: "listing", label: "Product status", options: [{ value: "published", label: "Published" }, { value: "draft", label: "Draft" }] }]} />
      <DataTable caption="Stock by product" rows={rows} rowKey={(p) => p.slug} params={params} basePath={base}
        empty={<EmptyState filtered={!!(query || level || listing)} clearHref={base} title={query || level || listing ? "No products match" : "No stock yet"}
          text={query || level || listing ? "Try another name, SKU or filter." : "Products appear here when you add sizes to them."} />}
        columns={[
          { key: "product", header: "Product", primary: true, sort: (p) => p.name, cell: (p) => <PrimaryCell href={`${base}/${encodeURIComponent(p.skus[0].sku)}`}
            title={p.name} sub={<StatusBadge status={productStatus(p.status)} />}
            thumb={<span className="ws-thumb">{p.image ? <img src={p.image} alt="" /> : <ImageOff aria-hidden />}</span>} /> },
          { key: "sizes", header: "Sizes · units", cell: (p) => <span className="ws-size-chips">{p.skus.map((l) => {
            const tone = l.stock === 0 ? "out" : low(l) ? "low" : "in";
            return <Link key={l.sku} href={`${base}/${encodeURIComponent(l.sku)}`} className={"ws-size-chip ws-size-chip--" + tone}
              title={`${l.sku}: ${l.stock} in stock`}><span>{l.size || "One size"}</span><strong>{l.stock}</strong></Link>; })}</span> },
          { key: "units", header: "Total", align: "end", sort: (p) => p.units, cell: (p) => <strong className={p.units === 0 ? "ws-negative" : undefined}>{p.units}</strong> },
          { key: "level", header: "Level", sort: (p) => (p.out ? 0 : p.low ? 1 : 2), cell: (p) => p.out
            ? <StatusBadge tone="critical">{p.out === p.skus.length ? "Out of stock" : `${p.out} size${p.out === 1 ? "" : "s"} out`}</StatusBadge>
            : p.low ? <StatusBadge tone="warning">{`${p.low} size${p.low === 1 ? "" : "s"} low`}</StatusBadge> : <StatusBadge tone="success">In stock</StatusBadge> },
          { key: "changed", header: "Last change", hide: "md", sort: (p) => p.lastChange, cell: (p) => p.lastChange ? when(p.lastChange) : "—" },
        ]}
        actions={(p) => <RowActions>
          {receive && <Link className="ws-icon-btn" href={`/staff/stock-receipts/new?product=${encodeURIComponent(p.slug)}`} aria-label={"Receive stock for " + p.name} data-tip="Receive stock">
            <PackagePlus aria-hidden /></Link>}
          {adjust && <Link className="ws-icon-btn" href={`${base}/${encodeURIComponent(p.skus[0].sku)}/adjust`} aria-label={"Adjust stock of " + p.name} data-tip="Adjust stock">
            <SlidersHorizontal aria-hidden /></Link>}
        </RowActions>} />
    </div>
  </>;
}
