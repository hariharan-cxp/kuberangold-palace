import Link from "next/link";
import { pageData } from "../../catalog/api";
import { ProductView } from "../../catalog/product-view";
import type { PublicProduct } from "../../catalog/types";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await pageData<PublicProduct>("/catalog/products/" + encodeURIComponent(slug));
  return <main className="sf-main sf-width sf-product-page">
    <nav className="sf-breadcrumb" aria-label="Breadcrumb">
      <Link href="/">Home</Link><span aria-hidden="true">/</span>
      <Link href="/shop">Jewellery</Link><span aria-hidden="true">/</span>
      <Link href={"/shop?category=" + encodeURIComponent(product.category)}>{product.category}</Link><span aria-hidden="true">/</span>
      <span aria-current="page">{product.details.name}</span>
    </nav>
    <ProductView product={product} />
  </main>;
}
