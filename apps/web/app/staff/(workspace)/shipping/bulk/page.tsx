import { DeliveryPinBulkForm } from "@/components/staff/delivery-pin-bulk-form";
import { PageHeader } from "@/components/workspace/page-header";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Add many PIN codes" };

export default async function BulkPinsPage() {
  await requireStaffPage("shipping.manage");
  return <>
    <PageHeader title="Add many PIN codes" back={{ href: "/staff/shipping", label: "Shipping" }} meta="One fee, area and status for every code you paste." />
    <DeliveryPinBulkForm />
  </>;
}
