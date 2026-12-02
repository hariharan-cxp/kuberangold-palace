import Link from "next/link";
import { pageData } from "../../catalog/api";
import type { Collection, StaffProduct } from "../../catalog/types";
import { StaffNav } from "../ui";
import { CollectionEditor } from "./editor";

export default async function StaffCollections({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string }> }) {
  const [view, collections, products] = await Promise.all([
    searchParams, pageData<Collection[]>("/catalog/staff/collections", true),
    pageData<StaffProduct[]>("/catalog/staff/products", true),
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
