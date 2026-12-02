import Link from "next/link";
import { fetchPageData } from "@/lib/api/palace-api";
import { ProductDetails } from "@/components/product/product-details";
import type { Category, StaffProduct } from "@/lib/catalog/types";
import { StaffNav } from "@/components/staff/staff-nav";
import { ProductEditor } from "@/components/staff/product-editor";
import { requireStaffPage } from "@/lib/staff/staff-access";

export default async function StaffProductEditorPage({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<{ saved?: string; preview?: string }>;
}) {
  await requireStaffPage("catalog.manage");
  const [{ slug }, view] = await Promise.all([params, searchParams]);
  const product = slug === "new" ? undefined : await fetchPageData<StaffProduct>("/catalog/staff/products/" + encodeURIComponent(slug), true);
  if (!product) await fetchPageData<StaffProduct[]>("/catalog/staff/products", true);
  const categories = await fetchPageData<Category[]>("/catalog/categories");
  return <main className="palace-commerce page-width">
    <StaffNav />
    {view.preview && product ? <>
      <p className="palace-kicker">Staff preview</p><Link href={"/staff/products/" + slug}>Back to editor</Link>
      <ProductDetails product={{ ...product, variants: product.variants.map(({ stock, ...variant }) => ({ ...variant, available: stock > 0 })) }} />
    </> : <>
      <div className="palace-title-row"><h1>{product?.details.name ?? "Add product"}</h1>
        {product && <Link href={"?preview=1"}>Preview saved product</Link>}</div>
      {view.saved && <p role="status">Product saved.</p>}
      <ProductEditor key={product?.revision ?? 0} product={product} categories={categories} />
    </>}
  </main>;
}
