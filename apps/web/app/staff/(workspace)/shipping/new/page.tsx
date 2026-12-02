import { DeliveryPinForm } from "@/components/staff/delivery-pin-form";
import { PageHeader } from "@/components/workspace/page-header";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Add PIN code" };

export default async function NewPinPage() {
  await requireStaffPage("shipping.manage");
  return <>
    <PageHeader title="Add PIN code" back={{ href: "/staff/shipping", label: "Shipping" }} />
    <DeliveryPinForm />
  </>;
}
