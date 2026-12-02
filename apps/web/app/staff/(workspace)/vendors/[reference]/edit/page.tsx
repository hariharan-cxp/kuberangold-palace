import { VendorForm } from "@/components/staff/vendor-form";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { Vendor, VendorEvent } from "@/lib/stock/types";

export const metadata = { title: "Edit vendor" };

export default async function EditVendorPage({ params }: { params: Promise<{ reference: string }> }) {
  await requireStaffPage("vendors.manage");
  const { reference } = await params;
  const { vendor } = await fetchPageData<{ vendor: Vendor; events: VendorEvent[] }>("/staff-api/vendors/" + encodeURIComponent(reference), true);
  return <>
    <PageHeader title={"Edit " + vendor.name} back={{ href: "/staff/vendors/" + vendor.reference, label: vendor.name }} meta={vendor.reference} />
    <VendorForm key={vendor.version} vendor={vendor} />
  </>;
}
