import { CatalogListing } from "@/components/shop/catalog-listing";

export const metadata = { title: "Shop jewellery" };

/** All jewellery, with filters (category, metal, price; purity and weight for rings) and sort. */
export default async function ShopPage({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  return <CatalogListing search={await searchParams} />;
}
