import { ProductForm } from "@/components/staff/product-form";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import type { Category } from "@/lib/catalog/types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireStaffPage("catalog.manage");
  const categories = await fetchPageData<Category[]>("/catalog/staff/categories", true);
  return <>
    <PageHeader title="Add product" back={{ href: "/staff/products", label: "Products" }} meta="Save as a draft first; publish when the photos and prices are ready." />
    <ProductForm categories={categories} />
  </>;
}
