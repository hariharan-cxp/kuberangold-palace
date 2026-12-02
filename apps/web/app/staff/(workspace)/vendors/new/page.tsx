import { VendorForm } from "@/components/staff/vendor-form";
import { PageHeader } from "@/components/workspace/page-header";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Add vendor" };

export default async function NewVendorPage() {
  await requireStaffPage("vendors.manage");
  return <>
    <PageHeader title="Add vendor" back={{ href: "/staff/vendors", label: "Vendors" }} meta="You'll choose this vendor when you record stock received from them." />
    <VendorForm />
  </>;
}
