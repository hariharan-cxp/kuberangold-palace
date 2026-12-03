import Link from "next/link";
import { ExternalLink, Eye, Pencil } from "lucide-react";
import { ProductStatusMenu } from "@/components/staff/product-status-menu";
import { Card, DescriptionList, DetailLayout, Timeline } from "@/components/workspace/card";
import { DataTable } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData, fetchPalaceApi } from "@/lib/api/palace-api";
import type { Category, StaffProduct, StaffVariant } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format/currency";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { productStatus, stockStatus } from "@/lib/staff/status";
import { describeChanges, type ProductHistoryEntry } from "@/lib/staff/product-changes";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Product" };

/** One product: photos, sizes with prices and stock, and its publication status. */
export default async function ProductPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireStaffPage("catalog.manage");
  const [{ slug }, view] = await Promise.all([params, searchParams]);
  const [product, categories, history] = await Promise.all([
    fetchPageData<StaffProduct>("/catalog/staff/products/" + encodeURIComponent(slug), true), fetchPageData<Category[]>("/catalog/staff/categories", true),
    // The history is extra: if it can't be read, the product page still opens.
    fetchPalaceApi<ProductHistoryEntry[]>("/catalog/staff/products/" + encodeURIComponent(slug) + "/history", undefined, true).catch(() => []),
  ]);
  const categoryName = (s: string) => categories.find((c) => c.slug === s)?.name ?? s;
  const base = "/staff/products/" + slug;
  return <>
    <Flash message={view.saved ? "Product saved." : null} clear={["saved"]} />
    <PageHeader title={product.details.name} badge={<StatusBadge status={productStatus(product.status)} />} back={{ href: "/staff/products", label: "Products" }}
      meta={`${product.slug} · revision ${product.revision}`}
      actions={<>
        {product.status === "published" && <a className="ws-btn" href={"/shop/" + product.slug} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden />View in store</a>}
        <Link className="ws-btn" href={base + "/preview"}><Eye aria-hidden />Preview</Link>
        <Link className="ws-btn ws-btn--primary" href={base + "/edit"}><Pencil aria-hidden />Edit</Link>
      </>} />
    <DetailLayout
      main={<>
        <Card title="Sizes and prices" count={product.variants.length} flush>
          <DataTable caption="Sizes and prices" rows={product.variants} rowKey={(v: StaffVariant) => v.sku} params={{}} basePath={base} paginate={false}
            empty={<EmptyState title="No sizes yet" text="Edit the product to add a size with its price." />}
            columns={[
              { key: "sku", header: "SKU", primary: true, cell: (v: StaffVariant) => <span className="ws-primary-cell">
                <Link href={"/staff/stock/" + encodeURIComponent(v.sku)} className="ws-mono">{v.sku}</Link><small>Size {v.details.size}</small></span> },
              { key: "purity", header: "Purity", cell: (v: StaffVariant) => v.details.purity },
              { key: "weight", header: "Weight", align: "end", cell: (v: StaffVariant) => v.details.weight + " g" },
              { key: "price", header: "Price", align: "end", cell: (v: StaffVariant) => formatPrice(v.price) },
              { key: "stock", header: "Stock", align: "end", cell: (v: StaffVariant) => v.stock },
              { key: "level", header: "Level", hide: "md", cell: (v: StaffVariant) => <StatusBadge status={stockStatus(v.stock, product.lowStockAt)} /> },
            ]} />
        </Card>
        <Card title="Photos" count={product.details.media.length}>
          {product.details.media.length === 0 ? <p className="ws-muted">No photos yet. A product needs photos before it's published.</p>
            : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 12 }}>
              {product.details.media.map((m, i) => <figure key={i} style={{ margin: 0 }}>
                <img src={m.url} alt={m.alt} style={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 8, border: "1px solid var(--ws-border)" }} />
                <figcaption className="ws-muted" style={{ fontSize: 12, marginTop: 4 }}>{i === 0 ? "Main · " : ""}{m.alt}</figcaption>
              </figure>)}
            </div>}
        </Card>
        <Card title="Description"><p style={{ whiteSpace: "pre-line" }}>{product.details.description || <span className="ws-muted">No description.</span>}</p></Card>
        <Card title="History" count={history.length}>
          <Timeline empty="No saves recorded yet." items={history.map((entry) => ({
            title: entry.note,
            detail: describeChanges(entry.previous, entry.resulting, categoryName).map((line, i) => <span key={i} style={{ display: "block" }}>{line}</span>),
            meta: `${when(entry.at)} · ${entry.actorName || entry.actor}`,
          }))} />
        </Card>
      </>}
      side={<>
        <Card title="Status">
          <div className="ws-stack" style={{ gap: 12 }}>
            <div><StatusBadge status={productStatus(product.status)} /></div>
            <p className="ws-muted" style={{ margin: 0 }}>{product.status === "published" ? "On the storefront for customers to buy."
              : product.status === "draft" ? "Only staff can see it." : "Off the storefront. Past orders keep it."}</p>
            <ProductStatusMenu slug={product.slug} name={product.details.name} status={product.status} buttons />
          </div>
        </Card>
        <Card title="Details">
          <DescriptionList single items={[
            ["Category", categories.find((c) => c.slug === product.category)?.name ?? product.category],
            ["Metal", product.details.metal === "silver" ? "Silver" : "Gold"],
            ["Total stock", product.variants.reduce((s, v) => s + v.stock, 0) + " units"],
          ]} />
        </Card>
      </>} />
  </>;
}
