import Link from "next/link";
import { pageData } from "../../../catalog/api";
import { ProductView } from "../../../catalog/product-view";
import type { Category, StaffProduct } from "../../../catalog/types";
import { StaffNav } from "../../ui";
import { ProductEditor } from "../editor";

export default async function EditProduct({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<{ saved?: string; preview?: string }>;
}) {
  const [{ slug }, view] = await Promise.all([params, searchParams]);
  const product = slug === "new" ? undefined : await pageData<StaffProduct>("/catalog/staff/products/" + encodeURIComponent(slug), true);
  if (!product) await pageData<StaffProduct[]>("/catalog/staff/products", true);
  const categories = await pageData<Category[]>("/catalog/categories");
  return <main className="palace-commerce page-width">
    <StaffNav />
    {view.preview && product ? <>
      <p className="palace-kicker">Staff preview</p><Link href={"/staff/products/" + slug}>Back to editor</Link>
      <ProductView product={{ ...product, variants: product.variants.map(({ stock, ...variant }) => ({ ...variant, available: stock > 0 })) }} />
    </> : <>
      <div className="palace-title-row"><h1>{product?.details.name ?? "Add product"}</h1>
        {product && <Link href={"?preview=1"}>Preview saved product</Link>}</div>
      {view.saved && <p role="status">Product saved.</p>}
      <ProductEditor key={product?.revision ?? 0} product={product} categories={categories} />
    </>}
  </main>;
}
