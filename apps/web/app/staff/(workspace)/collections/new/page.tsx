import { CollectionForm } from "@/components/staff/collection-form";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import type { StaffProduct } from "@/lib/catalog/types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Add collection" };

export default async function NewCollectionPage() {
  await requireStaffPage("catalog.manage");
  const products = await fetchPageData<StaffProduct[]>("/catalog/staff/products", true);
  return <>
    <PageHeader title="Add collection" back={{ href: "/staff/collections", label: "Collections" }} />
    <CollectionForm products={products} />
  </>;
}
