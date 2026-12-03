import { PrintButton } from "@/components/order/print-button";
import { PackingSlip } from "@/components/staff/packing-slip";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPalaceApi } from "@/lib/api/palace-api";
import type { StaffOrderDetail } from "@/lib/staff/order-types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Packing slips" };

/** Packing slips for several orders (?numbers=KP-ORD-1,KP-ORD-2), one per printed page. Orders that can't be loaded are listed. */
export default async function PackingSlipsPage({ searchParams }: { searchParams: Promise<{ numbers?: string }> }) {
  await requireStaffPage("orders.view");
  const numbers = [...new Set(String((await searchParams).numbers ?? "").split(",").map((n) => n.trim()).filter(Boolean))].slice(0, 50);
  const loaded = await Promise.all(numbers.map((n) => fetchPalaceApi<StaffOrderDetail>("/staff-api/orders/" + encodeURIComponent(n), undefined, true).catch(() => n)));
  const slips = loaded.filter((d): d is StaffOrderDetail => typeof d !== "string");
  const missing = loaded.filter((d): d is string => typeof d === "string");
  return <>
    <div className="ws-no-print"><PageHeader title={`Packing slips · ${slips.length}`} back={{ href: "/staff/orders?tab=pack", label: "Ready to pack" }}
      meta={missing.length ? "Not found: " + missing.join(", ") : "Each slip prints on its own page."} actions={slips.length > 0 && <PrintButton label="Print all" />} /></div>
    {slips.map((d) => <PackingSlip key={d.order.number} detail={d} />)}
  </>;
}
