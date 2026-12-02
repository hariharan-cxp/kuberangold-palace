import { ProductForm } from "@/components/staff/product-form";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import type { Category, StaffProduct } from "@/lib/catalog/types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaffPage("catalog.manage");
  const { slug } = await params;
  const [product, categories] = await Promise.all([
    fetchPageData<StaffProduct>("/catalog/staff/products/" + encodeURIComponent(slug), true), fetchPageData<Category[]>("/catalog/staff/categories", true),
  ]);
  return <>
    <PageHeader title={"Edit " + product.details.name} back={{ href: "/staff/products/" + slug, label: product.details.name }} meta={product.slug} />
    <ProductForm key={product.revision} product={product} categories={categories} />
  </>;
}
