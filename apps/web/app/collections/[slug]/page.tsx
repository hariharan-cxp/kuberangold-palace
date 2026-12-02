import Link from "next/link";
import { notFound } from "next/navigation";
import { PalaceApiError } from "@/lib/api/palace-api";
import { CatalogUnavailableError, fetchCatalog } from "@/lib/catalog/saved-catalog";
import { UnavailablePanel } from "@/components/layout/unavailable-panel";
import { ProductGrid } from "@/components/product/product-grid";
import { PageBanner } from "@/components/layout/page-banner";
import { storefrontImage } from "@/content/home-merchandising";
import { shopBanner } from "@/content/shop-banners";
import type { Collection, PublicProduct } from "@/lib/catalog/types";

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let collection: Collection, products: PublicProduct[];
  try {
    collection = (await fetchCatalog<Collection>("/catalog/collections/" + encodeURIComponent(slug))).data;
    products = (await Promise.all(collection.products.map(async (product) => {
      try {
        return (await fetchCatalog<PublicProduct>("/catalog/products/" + encodeURIComponent(product))).data;
      } catch (error) {
        if (error instanceof PalaceApiError && error.status === 404) return null;
        throw error;
      }
    }))).filter((product) => product !== null);
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 404) notFound();
    if (error instanceof CatalogUnavailableError) return <UnavailablePanel title="This collection is unavailable for a moment" />;
    throw error;
  }

  return <main className="sf-main sf-listing">
    {collection.image
      ? <PageBanner image={collection.image} alt={collection.imageAlt} />
      : <PageBanner image={storefrontImage(shopBanner("").image)} alt={shopBanner("").alt} position={shopBanner("").position} />}
    <div className="sf-listing-head">
      <div className="sf-width">
        <nav className="sf-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/collections">Collections</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{collection.name}</span>
        </nav>
        <h1>{collection.name} <span>({products.length === 1 ? "1 design" : products.length + " designs"})</span></h1>
      </div>
    </div>
    <section className="sf-width sf-section--flush" aria-label={collection.name}>
      <ProductGrid products={products} />
    </section>
  </main>;
}
