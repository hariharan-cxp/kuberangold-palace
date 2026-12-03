import Link from "next/link";
import { ImageOff, Plus } from "lucide-react";
import { ActiveSwitch } from "@/components/workspace/active-switch";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { EditAction, RowActions } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData, fetchPalaceApi } from "@/lib/api/palace-api";
import { categoryNote, type CategoryHistoryEntry } from "@/lib/staff/product-changes";
import { when } from "@/lib/stock/stock-labels";
import type { Category, StaffProduct } from "@/lib/catalog/types";
import { matches, param, type ListParams } from "@/lib/staff/list";
import { staffSetCategoryActive } from "@/lib/staff/staff-actions";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { activeStatus } from "@/lib/staff/status";

export const metadata = { title: "Categories" };
const base = "/staff/categories";
const saved: Record<string, string> = { added: "Category created.", updated: "Category saved." };

/**
 * The categories master: what products can be filed under, and what the storefront's Shop by Category, menus and filters
 * show. A category appears on the storefront while it is active and has a published product.
 */
export default async function StaffCategoriesPage({ searchParams }: { searchParams: Promise<ListParams & { saved?: string }> }) {
  await requireStaffPage("catalog.manage");
  const [params, categories, products, changes] = await Promise.all([
    searchParams, fetchPageData<Category[]>("/catalog/staff/categories", true), fetchPageData<StaffProduct[]>("/catalog/staff/products", true),
    fetchPalaceApi<CategoryHistoryEntry[]>("/catalog/staff/categories/history", undefined, true).catch(() => []),
  ]);
  const lastChange = new Map(changes.map((entry) => [entry.resulting.slug, entry]));
  const q = param(params, "q"), status = param(params, "status");
  const searched = categories.filter((c) => matches(q, c.name, c.slug));
  const rows = searched.filter((c) => !status || (status === "active") === (c.active !== false));
  const count = (slug: string, publishedOnly = false) => products.filter((p) => p.category === slug && (!publishedOnly || p.status === "published")).length;
  return <>
    <Flash message={saved[String(params.saved)]} clear={["saved"]} />
    <PageHeader title="Categories" count={categories.length} meta="What products are filed under, and what Shop by Category and the menus show."
      actions={<Link className="ws-btn ws-btn--primary" href={base + "/new"}><Plus aria-hidden />Add category</Link>} />
    <Tabs label="Category status" params={params} basePath={base} tabs={[
      { value: "", label: "All", count: searched.length }, { value: "active", label: "Active", count: searched.filter((c) => c.active !== false).length },
      { value: "inactive", label: "Inactive", count: searched.filter((c) => c.active === false).length }]} />
    <div className="ws-card ws-list">
      <FilterBar basePath={base} params={params} keep={["status"]} search={{ param: "q", placeholder: "Search category name" }} />
      <DataTable caption="Categories" rows={rows} rowKey={(c) => c.slug} params={params} basePath={base} muted={(c) => c.active === false}
        empty={q || status ? <EmptyState filtered clearHref={base} title="No categories match" />
          : <EmptyState title="No categories yet" text="Add categories such as Rings or Earrings to file products under." action={{ href: base + "/new", label: "Add category" }} />}
        columns={[
          { key: "name", header: "Category", primary: true, sort: (c) => c.name, cell: (c) => <PrimaryCell href={`${base}/${c.slug}/edit`} title={c.name} sub={c.slug}
            thumb={<span className="ws-thumb">{c.image ? <img src={c.image} alt="" /> : <ImageOff aria-hidden />}</span>} /> },
          { key: "order", header: "Order", align: "end", sort: (c) => c.position ?? 100, cell: (c) => c.position ?? <span className="ws-muted">—</span> },
          { key: "products", header: "Products", align: "end", sort: (c) => count(c.slug), cell: (c) => count(c.slug) },
          { key: "published", header: "Published", align: "end", hide: "md", sort: (c) => count(c.slug, true), cell: (c) => count(c.slug, true) },
          { key: "storefront", header: "On storefront", hide: "md", sort: (c) => (c.active !== false && count(c.slug, true) ? 0 : 1),
            cell: (c) => c.active !== false && count(c.slug, true) ? "Shown" : <span className="ws-muted">{c.active === false ? "Hidden" : "No published products"}</span> },
          { key: "changed", header: "Last change", hide: "md", sort: (c) => -(Date.parse(lastChange.get(c.slug)?.at ?? "") || 0),
            cell: (c) => { const entry = lastChange.get(c.slug);
              return entry ? <span className="ws-primary-cell"><span>{categoryNote(entry)}</span><small>{when(entry.at)} · {entry.actorName || entry.actor}</small></span>
                : <span className="ws-muted">Set up with the store</span>; } },
          { key: "status", header: "Status", sort: (c) => (c.active !== false ? 0 : 1), cell: (c) => <StatusBadge status={activeStatus(c.active !== false)} /> },
        ]}
        actions={(c) => <RowActions>
          <EditAction href={`${base}/${c.slug}/edit`} name={c.name} />
          <ActiveSwitch active={c.active !== false} name={c.name} action={staffSetCategoryActive} fields={{ slug: c.slug, name: c.name }}
            disabled={c.active !== false && count(c.slug, true) > 0} disabledReason="Has published products: move or unpublish them first"
            offMessage="The category is hidden from the storefront and can't be chosen for products. Its draft products keep it." />
        </RowActions>} />
    </div>
  </>;
}
