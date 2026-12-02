import { ProductDetails } from "@/components/product/product-details";
import { Note } from "@/components/workspace/card";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import type { StaffProduct } from "@/lib/catalog/types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Preview product" };

/** The saved product as customers will see it, including drafts. */
export default async function PreviewProductPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaffPage("catalog.manage");
  const { slug } = await params;
  const product = await fetchPageData<StaffProduct>("/catalog/staff/products/" + encodeURIComponent(slug), true);
  return <>
    <PageHeader title={"Preview: " + product.details.name} back={{ href: "/staff/products/" + slug, label: product.details.name }} />
    <Note>This is the last saved version, shown as it will appear on the storefront.</Note>
    <div className="ws-card" style={{ marginTop: 20, padding: 24, overflow: "hidden" }}>
      <ProductDetails product={{ ...product, variants: product.variants.map(({ stock, ...variant }) => ({ ...variant, available: stock > 0 })) }} />
    </div>
  </>;
}
