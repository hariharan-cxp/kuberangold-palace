import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/staff/category-form";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import type { Category, StaffProduct } from "@/lib/catalog/types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Edit category" };

export default async function EditCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaffPage("catalog.manage");
  const { slug } = await params;
  const [categories, products] = await Promise.all([
    fetchPageData<Category[]>("/catalog/staff/categories", true), fetchPageData<StaffProduct[]>("/catalog/staff/products", true),
  ]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  const published = products.filter((p) => p.category === slug && p.status === "published").length;
  return <>
    <PageHeader title={"Edit " + category.name} back={{ href: "/staff/categories", label: "Categories" }} />
    <CategoryForm category={category} published={published} />
  </>;
}
