import { PrintButton } from "@/components/order/print-button";
import { PackingSlip } from "@/components/staff/packing-slip";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import type { StaffOrderDetail } from "@/lib/staff/order-types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Packing slip" };

export default async function PackingSlipPage({ params }: { params: Promise<{ number: string }> }) {
  await requireStaffPage("orders.view");
  const { number } = await params;
  const detail = await fetchPageData<StaffOrderDetail>("/staff-api/orders/" + encodeURIComponent(number), true);
  return <>
    <div className="ws-no-print"><PageHeader title={"Packing slip " + detail.order.number} back={{ href: "/staff/orders/" + detail.order.number, label: detail.order.number }}
      actions={<PrintButton label="Print" />} /></div>
    <PackingSlip detail={detail} />
  </>;
}
