import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { pinLabel } from "@/lib/shipping/pin-labels";
import { ActiveSwitch } from "@/components/workspace/active-switch";
import { Card, DescriptionList, DetailLayout, Timeline } from "@/components/workspace/card";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { findStaffPin } from "@/lib/shipping/staff-pins";
import type { DeliveryPinEvent } from "@/lib/shipping/types";
import { staffSetPinActive } from "@/lib/staff/shipping-actions";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { activeStatus } from "@/lib/staff/status";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "PIN code" };
const eventLabels: Record<DeliveryPinEvent["eventType"], string> = {
  created: "Created", fee_changed: "Fee changed", activated: "Activated", deactivated: "Deactivated", updated: "Several details changed", area_changed: "Area changed",
};
const saved: Record<string, string> = { added: "PIN code added.", updated: "PIN code saved." };
const money = (v: string) => Number(v) === 0 ? "Free" : formatPrice(v);

export default async function PinPage({ params, searchParams }: { params: Promise<{ pin: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireStaffPage("shipping.manage");
  const [{ pin: slug }, view] = await Promise.all([params, searchParams]);
  const pin = await findStaffPin(slug);
  if (!pin) notFound();
  const events = await fetchPageData<DeliveryPinEvent[]>("/shipping/staff/pins/" + encodeURIComponent(pin.pin) + "/events", true);
  return <>
    <Flash message={saved[view.saved ?? ""]} clear={["saved"]} />
    <PageHeader title={pinLabel(pin.pin) + (pin.area ? " · " + pin.area : "")} back={{ href: "/staff/shipping", label: "Shipping" }} badge={<StatusBadge status={activeStatus(pin.active)} />}
      meta={pin.pin === "*" ? "Fallback rule (*) for every PIN code not listed" : "Delivery PIN code"}
      actions={<Link className="ws-btn ws-btn--primary" href={`/staff/shipping/${slug}/edit`}><Pencil aria-hidden />Edit</Link>} />
    <DetailLayout
      main={<Card title="History" count={events.length}>
        <Timeline items={events.map((e) => ({ title: eventLabels[e.eventType],
          detail: `${e.previousFee != null && e.previousFee !== e.fee ? money(e.previousFee) + " → " : ""}${money(e.fee)} · ${e.active ? "Active" : "Inactive"} · ${e.reason}`,
          meta: `${when(e.occurredAt)} · ${e.staffEmail}` }))} />
      </Card>}
      side={<>
        <Card title="Status">
          <div className="ws-row" style={{ justifyContent: "space-between" }}>
            <StatusBadge status={activeStatus(pin.active)} />
            <ActiveSwitch active={pin.active} name={pinLabel(pin.pin)} action={staffSetPinActive} fields={{ pin: pin.pin }} askReason
              offMessage="Customers can't check out to this PIN code until it's activated again. Orders already placed aren't affected." />
          </div>
        </Card>
        <Card title="Details">
          <DescriptionList single items={[["Delivery fee", money(pin.fee)], pin.pin !== "*" && ["Area", pin.area || "—"],
            pin.pin !== "*" && ["Orders placed here", pin.orderCount ?? 0], ["Last changed", when(pin.updatedAt), pin.updatedByName ?? pin.updatedBy]]} />
        </Card>
      </>} />
  </>;
}
