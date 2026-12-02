import { notFound } from "next/navigation";
import { UnavailablePanel } from "@/components/layout/unavailable-panel";
import { CatalogListing } from "@/components/shop/catalog-listing";
import { PalaceApiError } from "@/lib/api/palace-api";
import { CatalogUnavailableError, fetchCatalog } from "@/lib/catalog/saved-catalog";
import type { Collection } from "@/lib/catalog/types";

/** One collection's designs, with the same filters and sort as the shop, limited to what the collection has. */
export default async function CollectionPage({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[]>>;
}) {
  const { slug } = await params;
  let collection: Collection;
  try {
    collection = (await fetchCatalog<Collection>("/catalog/collections/" + encodeURIComponent(slug))).data;
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 404) notFound();
    if (error instanceof CatalogUnavailableError) return <UnavailablePanel title="This collection is unavailable for a moment" />;
    throw error;
  }
  return <CatalogListing search={await searchParams} collection={collection} />;
}
