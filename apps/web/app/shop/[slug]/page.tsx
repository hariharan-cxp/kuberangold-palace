import Link from "next/link";
import { notFound } from "next/navigation";
import { PalaceApiError } from "@/lib/api/palace-api";
import { UnavailablePanel } from "@/components/layout/unavailable-panel";
import { CatalogUnavailableError, fetchCatalog } from "@/lib/catalog/saved-catalog";
import { storefrontSummary } from "@/lib/catalog/storefront";
import { ProductDetails } from "@/components/product/product-details";
import type { PublicProduct } from "@/lib/catalog/types";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let product: PublicProduct;
  try {
    product = (await fetchCatalog<PublicProduct>("/catalog/products/" + encodeURIComponent(slug))).data;
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 404) notFound();
    if (error instanceof CatalogUnavailableError) return <UnavailablePanel title="This design is unavailable for a moment" />;
    throw error;
  }
  const categoryName = (await storefrontSummary()).summary.categories.find((item) => item.slug === product.category)?.name ?? product.category;
  return <main className="sf-main sf-width sf-product-page">
    <nav className="sf-breadcrumb" aria-label="Breadcrumb">
      <Link href="/">Home</Link><span aria-hidden="true">/</span>
      <Link href="/shop">Jewellery</Link><span aria-hidden="true">/</span>
      <Link href={"/shop?category=" + encodeURIComponent(product.category)}>{categoryName}</Link><span aria-hidden="true">/</span>
      <span aria-current="page">{product.details.name}</span>
    </nav>
    <ProductDetails product={product} />
  </main>;
}
