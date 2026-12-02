import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { ActiveSwitch } from "@/components/workspace/active-switch";
import { Card, DetailLayout } from "@/components/workspace/card";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import type { Collection, StaffProduct } from "@/lib/catalog/types";
import { staffSetCollectionActive } from "@/lib/staff/staff-actions";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { activeStatus, productStatus } from "@/lib/staff/status";

export const metadata = { title: "Collection" };
const saved: Record<string, string> = { added: "Collection created.", updated: "Collection saved." };

export default async function CollectionPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireStaffPage("catalog.manage");
  const [{ slug }, view] = await Promise.all([params, searchParams]);
  const [collections, products] = await Promise.all([
    fetchPageData<Collection[]>("/catalog/staff/collections", true), fetchPageData<StaffProduct[]>("/catalog/staff/products", true),
  ]);
  const collection = collections.find((c) => c.slug === slug);
  if (!collection) notFound();
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const rows = collection.products.map((s, index) => ({ slug: s, index, product: bySlug.get(s) }));
  const live = rows.filter((r) => r.product?.status === "published").length;
  return <>
    <Flash message={saved[String(view.saved)]} clear={["saved"]} />
    <PageHeader title={collection.name} badge={<StatusBadge status={activeStatus(collection.active)} />} back={{ href: "/staff/collections", label: "Collections" }}
      meta={collection.slug} actions={<Link className="ws-btn ws-btn--primary" href={`/staff/collections/${slug}/edit`}><Pencil aria-hidden />Edit</Link>} />
    <DetailLayout
      main={<Card title="Products" count={rows.length} description="In display order. Only published products appear on the storefront." flush>
        <DataTable caption="Products in this collection" rows={rows} rowKey={(r) => r.slug} params={{}} basePath={"/staff/collections/" + slug} paginate={false}
          empty={<EmptyState title="No products yet" text="Edit the collection to add products." />}
          columns={[
            { key: "pos", header: "#", cell: (r) => r.index + 1 },
            { key: "name", header: "Product", primary: true, cell: (r) => <PrimaryCell href={r.product ? "/staff/products/" + r.slug : undefined} title={r.product?.details.name ?? r.slug} sub={r.slug} /> },
            { key: "status", header: "Status", cell: (r) => r.product ? <StatusBadge status={productStatus(r.product.status)} /> : "Missing" },
          ]} />
      </Card>}
      side={<>
        <Card title="Status">
          <div className="ws-row" style={{ justifyContent: "space-between" }}>
            <StatusBadge status={activeStatus(collection.active)} />
            <ActiveSwitch active={collection.active} name={collection.name} action={staffSetCollectionActive} fields={{ slug, name: collection.name }}
              offMessage="The collection is hidden from the storefront. Its products stay published and it keeps its product list." />
          </div>
          <p className="ws-muted" style={{ marginBottom: 0 }}>{!collection.active ? "Hidden from the storefront." : live > 0
            ? `On the storefront with ${live} published product${live === 1 ? "" : "s"}.` : "Not shown yet: it has no published products."}</p>
        </Card>
        <Card title="Featured image">
          {collection.image ? <img src={collection.image} alt={collection.imageAlt} style={{ width: "100%", borderRadius: 8, border: "1px solid var(--ws-border)" }} />
            : <p className="ws-muted">No image.</p>}
          <p className="ws-muted" style={{ fontSize: 13, marginBottom: 0 }}>{collection.imageAlt}</p>
        </Card>
      </>} />
  </>;
}
