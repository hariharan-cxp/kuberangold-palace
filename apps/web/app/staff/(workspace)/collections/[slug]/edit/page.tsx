import { notFound } from "next/navigation";
import { CollectionForm } from "@/components/staff/collection-form";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import type { Category, Collection, StaffProduct } from "@/lib/catalog/types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Edit collection" };

export default async function EditCollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaffPage("catalog.manage");
  const { slug } = await params;
  const [collections, products, categories] = await Promise.all([
    fetchPageData<Collection[]>("/catalog/staff/collections", true), fetchPageData<StaffProduct[]>("/catalog/staff/products", true),
    fetchPageData<Category[]>("/catalog/staff/categories", true),
  ]);
  const collection = collections.find((c) => c.slug === slug);
  if (!collection) notFound();
  return <>
    <PageHeader title={"Edit " + collection.name} back={{ href: "/staff/collections/" + slug, label: collection.name }} meta={slug} />
    <CollectionForm collection={collection} products={products} categories={categories} />
  </>;
}
