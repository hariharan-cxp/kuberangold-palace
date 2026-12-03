import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/staff/category-form";
import { Card, Timeline } from "@/components/workspace/card";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData, fetchPalaceApi } from "@/lib/api/palace-api";
import { categoryNote, describeCategoryChanges, type CategoryHistoryEntry } from "@/lib/staff/product-changes";
import { when } from "@/lib/stock/stock-labels";
import type { Category, StaffProduct } from "@/lib/catalog/types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Edit category" };

export default async function EditCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaffPage("catalog.manage");
  const { slug } = await params;
  const [categories, products, history] = await Promise.all([
    fetchPageData<Category[]>("/catalog/staff/categories", true), fetchPageData<StaffProduct[]>("/catalog/staff/products", true),
    // The history is extra: if it can't be read, the edit page still opens.
    fetchPalaceApi<CategoryHistoryEntry[]>(`/catalog/staff/categories/${encodeURIComponent(slug)}/history`, undefined, true).catch(() => []),
  ]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  const published = products.filter((p) => p.category === slug && p.status === "published").length;
  return <>
    <PageHeader title={"Edit " + category.name} back={{ href: "/staff/categories", label: "Categories" }} />
    <CategoryForm category={category} published={published} />
    <div style={{ marginTop: 20 }}><Card title="History" count={history.length}>
      <Timeline empty="No changes recorded yet. The default categories were set up with the store." items={history.map((entry) => ({
        title: categoryNote(entry),
        detail: describeCategoryChanges(entry.previous, entry.resulting).map((line, i) => <span key={i} style={{ display: "block" }}>{line}</span>),
        meta: `${when(entry.at)} · ${entry.actorName || entry.actor}`,
      }))} />
    </Card></div>
  </>;
}
