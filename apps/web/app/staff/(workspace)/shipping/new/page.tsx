import { DeliveryPinForm } from "@/components/staff/delivery-pin-form";
import { PageHeader } from "@/components/workspace/page-header";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Add PIN code" };

/** ?pin= starts the form with that PIN code (from "Add it" under Check a PIN code). */
export default async function NewPinPage({ searchParams }: { searchParams: Promise<{ pin?: string }> }) {
  await requireStaffPage("shipping.manage");
  const { pin } = await searchParams;
  return <>
    <PageHeader title="Add PIN code" back={{ href: "/staff/shipping", label: "Shipping" }} />
    <DeliveryPinForm startPin={typeof pin === "string" && /^[1-9]\d{5}$/.test(pin) ? pin : undefined} />
  </>;
}
