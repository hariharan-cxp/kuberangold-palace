import { notFound } from "next/navigation";
import { DeliveryPinForm } from "@/components/staff/delivery-pin-form";
import { pinLabel } from "@/lib/shipping/pin-labels";
import { PageHeader } from "@/components/workspace/page-header";
import { findStaffPin } from "@/lib/shipping/staff-pins";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Edit PIN code" };

export default async function EditPinPage({ params }: { params: Promise<{ pin: string }> }) {
  await requireStaffPage("shipping.manage");
  const { pin: slug } = await params;
  const pin = await findStaffPin(slug);
  if (!pin) notFound();
  return <>
    <PageHeader title={"Edit " + pinLabel(pin.pin)} back={{ href: "/staff/shipping/" + slug, label: pinLabel(pin.pin) }} />
    <DeliveryPinForm key={pin.version} pin={pin} />
  </>;
}
