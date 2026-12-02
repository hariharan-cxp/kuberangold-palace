import Link from "next/link";
import { fetchPageData } from "@/lib/api/palace-api";
import type { Collection, StaffProduct } from "@/lib/catalog/types";
import { StaffNav } from "@/components/staff/staff-nav";
import { CollectionEditor } from "@/components/staff/collection-editor";
import { requireStaffPage } from "@/lib/staff/staff-access";

export default async function StaffCollectionsPage({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string }> }) {
  await requireStaffPage("catalog.manage");
  const [view, collections, products] = await Promise.all([
    searchParams, fetchPageData<Collection[]>("/catalog/staff/collections", true),
    fetchPageData<StaffProduct[]>("/catalog/staff/products", true),
  ]);
  const selected = collections.find((collection) => collection.slug === view.edit);
  return <main className="palace-commerce page-width">
    <StaffNav />
    <h1>Collections</h1>
    <nav className="palace-inline" aria-label="Edit collections">
      <Link href="/staff/collections">New collection</Link>
      {collections.map((collection) => <Link key={collection.slug} href={"?edit=" + collection.slug}>{collection.name}</Link>)}
    </nav>
    <h2>{selected ? "Edit " + selected.name : "New collection"}</h2>
    {view.saved && <p role="status">Collection saved.</p>}
    <CollectionEditor key={selected?.slug ?? "new"} collection={selected} products={products} />
  </main>;
}
