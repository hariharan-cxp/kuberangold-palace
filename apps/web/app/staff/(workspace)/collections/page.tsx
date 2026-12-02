import Link from "next/link";
import { redirect } from "next/navigation";
import { ImageOff, Plus } from "lucide-react";
import { ActiveSwitch } from "@/components/workspace/active-switch";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { EditAction, RowActions, ViewAction } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import type { Collection, StaffProduct } from "@/lib/catalog/types";
import { matches, param, type ListParams } from "@/lib/staff/list";
import { staffSetCollectionActive } from "@/lib/staff/staff-actions";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { activeStatus } from "@/lib/staff/status";

export const metadata = { title: "Collections" };
const base = "/staff/collections";

/** Curated groups of products for the storefront. Inactive collections are hidden but keep their products. */
export default async function StaffCollectionsPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  await requireStaffPage("catalog.manage");
  const [params, collections, products] = await Promise.all([
    searchParams, fetchPageData<Collection[]>("/catalog/staff/collections", true), fetchPageData<StaffProduct[]>("/catalog/staff/products", true),
  ]);
  if (param(params, "edit")) redirect(`${base}/${encodeURIComponent(param(params, "edit"))}`);
  const q = param(params, "q"), status = param(params, "status");
  const searched = collections.filter((c) => matches(q, c.name, c.slug));
  const rows = searched.filter((c) => !status || (status === "active") === c.active);
  const published = new Set(products.filter((p) => p.status === "published").map((p) => p.slug));
  return <>
    <PageHeader title="Collections" count={collections.length} meta="Curated groups of products shown on the storefront."
      actions={<Link className="ws-btn ws-btn--primary" href={base + "/new"}><Plus aria-hidden />Add collection</Link>} />
    <Tabs label="Collection status" params={params} basePath={base} tabs={[
      { value: "", label: "All", count: searched.length }, { value: "active", label: "Active", count: searched.filter((c) => c.active).length },
      { value: "inactive", label: "Inactive", count: searched.filter((c) => !c.active).length }]} />
    <div className="ws-card ws-list">
      <FilterBar basePath={base} params={params} keep={["status"]} search={{ param: "q", placeholder: "Search collection name or slug" }} />
      <DataTable caption="Collections" rows={rows} rowKey={(c) => c.slug} params={params} basePath={base} muted={(c) => !c.active}
        empty={q || status ? <EmptyState filtered clearHref={base} title="No collections match" />
          : <EmptyState title="No collections yet" text="Group products into collections to feature them on the storefront." action={{ href: base + "/new", label: "Add collection" }} />}
        columns={[
          { key: "name", header: "Collection", primary: true, sort: (c) => c.name, cell: (c) => <PrimaryCell href={`${base}/${c.slug}`} title={c.name} sub={c.slug}
            thumb={<span className="ws-thumb">{c.image ? <img src={c.image} alt="" /> : <ImageOff aria-hidden />}</span>} /> },
          { key: "products", header: "Products", align: "end", sort: (c) => c.products.length, cell: (c) => c.products.length },
          { key: "published", header: "Published", align: "end", hide: "md", sort: (c) => c.products.filter((s) => published.has(s)).length,
            cell: (c) => c.products.filter((s) => published.has(s)).length },
          { key: "homepage", header: "Homepage", hide: "md", sort: (c) => c.homepagePosition ?? 100,
            cell: (c) => c.homepagePosition != null ? "Row " + c.homepagePosition : <span className="ws-muted">—</span> },
          { key: "status", header: "Status", sort: (c) => (c.active ? 0 : 1), cell: (c) => <StatusBadge status={activeStatus(c.active)} /> },
        ]}
        actions={(c) => <RowActions>
          <ViewAction href={`${base}/${c.slug}`} name={c.name} />
          <EditAction href={`${base}/${c.slug}/edit`} name={c.name} />
          <ActiveSwitch active={c.active} name={c.name} action={staffSetCollectionActive} fields={{ slug: c.slug, name: c.name }}
            offMessage="The collection is hidden from the storefront. Its products stay published and it keeps its product list." />
        </RowActions>} />
    </div>
  </>;
}
