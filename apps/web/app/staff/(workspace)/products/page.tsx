import Link from "next/link";
import { ImageOff, Plus } from "lucide-react";
import { ProductStatusMenu } from "@/components/staff/product-status-menu";
import { BulkBar } from "@/components/workspace/bulk";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { EditAction, RowActions, ViewAction } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import type { Category, StaffProduct } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format/currency";
import { matches, param, type ListParams } from "@/lib/staff/list";
import { staffBulkProductStatus } from "@/lib/staff/staff-actions";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { productStatus } from "@/lib/staff/status";

export const metadata = { title: "Products" };
const base = "/staff/products";
const units = (p: StaffProduct) => p.variants.reduce((sum, v) => sum + v.stock, 0);
const outOfStock = (p: StaffProduct) => p.variants.some((v) => v.stock === 0);
function priceRange(p: StaffProduct) {
  const prices = p.variants.map((v) => Number(v.price)).filter((n) => !Number.isNaN(n));
  if (prices.length === 0) return "—";
  const low = Math.min(...prices), high = Math.max(...prices);
  return low === high ? formatPrice(low.toFixed(2)) : `${formatPrice(low.toFixed(2))} – ${formatPrice(high.toFixed(2))}`;
}

/** Every product with its status, prices and stock. Select products to publish, move to draft or archive them together. */
export default async function StaffProductsPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  await requireStaffPage("catalog.manage");
  const [params, products, categories] = await Promise.all([
    searchParams, fetchPageData<StaffProduct[]>("/catalog/staff/products", true), fetchPageData<Category[]>("/catalog/staff/categories", true),
  ]);
  const q = param(params, "q"), status = param(params, "status"), category = param(params, "category"), stock = param(params, "stock");
  const searched = products.filter((p) => matches(q, p.details.name, p.slug, ...p.variants.map((v) => v.sku))
    && (!category || p.category === category) && (!stock || (p.status === "published" && outOfStock(p))));
  const rows = searched.filter((p) => !status || p.status === status);
  const categoryName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug;
  const filtered = !!(q || status || category || stock);
  return <>
    <PageHeader title="Products" count={products.length} meta="Your catalog. Publish a product to put it on the storefront."
      actions={<Link className="ws-btn ws-btn--primary" href={base + "/new"}><Plus aria-hidden />Add product</Link>} />
    <Tabs label="Product status" params={params} basePath={base} tabs={[
      { value: "", label: "All", count: searched.length },
      ...["published", "draft", "archived"].map((s) => ({ value: s, label: productStatus(s).label, count: searched.filter((p) => p.status === s).length }))]} />
    <div className="ws-card ws-list">
      <BulkBar form="product-bulk" action={staffBulkProductStatus} noun={["product", "products"]}>
        <button className="ws-btn ws-btn--small" name="bulk" value="published">Publish</button>
        <button className="ws-btn ws-btn--small" name="bulk" value="draft">Move to draft</button>
        <ConfirmSubmit label="Archive" title="Archive the selected products?" confirmLabel="Archive" name="bulk" value="archived"
          message="Archived products leave the storefront and can't be bought. Past orders keep them." />
      </BulkBar>
      <FilterBar basePath={base} params={params} keep={["status"]} search={{ param: "q", placeholder: "Search name, slug or SKU" }}
        filters={[{ param: "category", label: "Category", options: categories.map((c) => ({ value: c.slug, label: c.name })) },
          { param: "stock", label: "Stock", options: [{ value: "out", label: "Published, a size out of stock" }] }]} />
      <DataTable caption="Products" rows={rows} rowKey={(p) => p.slug} params={params} basePath={base} muted={(p) => p.status === "archived"}
        selection={{ form: "product-bulk", name: "product", label: "products" }}
        empty={filtered ? <EmptyState filtered clearHref={base} title="No products match" text="Try another name or SKU, or clear the filters." />
          : <EmptyState title="No products yet" text="Add your first product with its sizes and prices, then publish it." action={{ href: base + "/new", label: "Add product" }} />}
        columns={[
          { key: "name", header: "Product", primary: true, sort: (p) => p.details.name, cell: (p) => <PrimaryCell href={`${base}/${p.slug}`} title={p.details.name}
            sub={`${p.variants.length} SKU${p.variants.length === 1 ? "" : "s"} · ${p.details.metal === "silver" ? "Silver" : "Gold"}`}
            thumb={<span className="ws-thumb">{p.details.media[0] ? <img src={p.details.media[0].url} alt="" /> : <ImageOff aria-hidden />}</span>} /> },
          { key: "category", header: "Category", hide: "md", sort: (p) => categoryName(p.category), cell: (p) => categoryName(p.category) },
          { key: "price", header: "Price", align: "end", sort: (p) => Math.min(...p.variants.map((v) => Number(v.price) || 0)), cell: priceRange },
          { key: "stock", header: "Stock", align: "end", sort: units, cell: (p) => <>{units(p)}{p.status === "published" && outOfStock(p) && <small className="ws-negative">Size out of stock</small>}</> },
          { key: "status", header: "Status", sort: (p) => p.status, cell: (p) => <StatusBadge status={productStatus(p.status)} /> },
        ]}
        actions={(p) => <RowActions>
          <ViewAction href={`${base}/${p.slug}`} name={p.details.name} />
          <EditAction href={`${base}/${p.slug}/edit`} name={p.details.name} />
          <ProductStatusMenu slug={p.slug} name={p.details.name} status={p.status} />
        </RowActions>} />
    </div>
  </>;
}
