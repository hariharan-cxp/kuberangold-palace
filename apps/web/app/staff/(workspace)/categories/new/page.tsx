import { CategoryForm } from "@/components/staff/category-form";
import { PageHeader } from "@/components/workspace/page-header";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Add category" };

export default async function NewCategoryPage() {
  await requireStaffPage("catalog.manage");
  return <>
    <PageHeader title="Add category" back={{ href: "/staff/categories", label: "Categories" }} />
    <CategoryForm />
  </>;
}
