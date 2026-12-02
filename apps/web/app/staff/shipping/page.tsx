import Link from "next/link";
import { DeliveryPinEditor } from "@/components/staff/delivery-pin-editor";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import type { DeliveryPin, DeliveryPinEvent } from "@/lib/shipping/types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Delivery PIN codes" };

const eventLabels: Record<DeliveryPinEvent["eventType"], string> = {
  created: "Created", fee_changed: "Fee changed", activated: "Activated", deactivated: "Deactivated", updated: "Fee and status changed",
};
const when = (value: string) => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const pinLabel = (pin: string) => pin === "*" ? "All other PIN codes (*)" : pin;

export default async function StaffShippingPage({ searchParams }: {
  searchParams: Promise<{ query?: string; status?: string; pin?: string; new?: string; saved?: string }>;
}) {
  await requireStaffPage("shipping.manage");
  const view = await searchParams;
  const filter = new URLSearchParams({ query: view.query ?? "", status: view.status ?? "" });
  const pins = await fetchPageData<DeliveryPin[]>("/shipping/staff/pins?" + filter, true);
  const selected = view.pin ? (await fetchPageData<DeliveryPin[]>("/shipping/staff/pins?query=" + encodeURIComponent(view.pin), true))
    .find((pin) => pin.pin === view.pin) : undefined;
  const events = selected ? await fetchPageData<DeliveryPinEvent[]>("/shipping/staff/pins/" + encodeURIComponent(selected.pin) + "/events", true) : [];
  const hasDefault = pins.some((pin) => pin.pin === "*");

  return <main className="palace-commerce page-width">
    <StaffNav />
    <div className="palace-title-row">
      <h1>Delivery PIN codes</h1>
      <Link href="?new=1">Add PIN code</Link>
    </div>
    <p>Customers can check out only to an active PIN code. An inactive PIN code blocks delivery even when the
      all-other-PIN-codes rule (*) exists. {hasDefault ? "The * rule is set." : "No * rule: unlisted PIN codes are not serviceable."}</p>
    {view.saved && <p role="status">PIN code {view.pin} saved.</p>}

    {(view.new || selected) && <section aria-labelledby="pin-editor-title">
      <h2 id="pin-editor-title">{selected ? "Edit " + pinLabel(selected.pin) : "Add PIN code"}</h2>
      <DeliveryPinEditor key={selected ? selected.pin + selected.version : "new"} pin={selected} />
      {selected && <>
        <h3>History</h3>
        <div className="palace-table"><table>
          <thead><tr><th>When</th><th>Change</th><th>Fee</th><th>Status</th><th>Staff</th><th>Reason</th></tr></thead>
          <tbody>{events.map((event, index) => <tr key={index}>
            <td>{when(event.occurredAt)}</td><td>{eventLabels[event.eventType]}</td>
            <td>{event.previousFee != null && event.previousFee !== event.fee ? formatPrice(event.previousFee) + " → " : ""}{formatPrice(event.fee)}</td>
            <td>{event.active ? "Active" : "Inactive"}</td><td>{event.staffEmail}</td><td>{event.reason}</td>
          </tr>)}</tbody>
        </table></div>
      </>}
    </section>}

    <form className="palace-inline palace-filters" role="search">
      <label>PIN code<input name="query" inputMode="numeric" maxLength={6} defaultValue={view.query} /></label>
      <label>Status<select name="status" defaultValue={view.status ?? ""}>
        <option value="">All</option><option value="active">Active</option><option value="inactive">Inactive</option>
      </select></label>
      <button>Filter</button>
    </form>
    {pins.length === 0 ? <p>No delivery PIN codes yet. Customers can&apos;t check out until you add one.</p>
      : <div className="palace-table"><table>
        <thead><tr><th>PIN code</th><th>Delivery fee</th><th>Status</th><th>Last changed by</th><th>Last changed</th><th /></tr></thead>
        <tbody>{pins.map((pin) => <tr key={pin.pin}>
          <td>{pinLabel(pin.pin)}</td><td>{Number(pin.fee) === 0 ? "Free" : formatPrice(pin.fee)}</td>
          <td>{pin.active ? "Active" : "Inactive"}</td><td>{pin.updatedBy}</td><td>{when(pin.updatedAt)}</td>
          <td><Link href={"?pin=" + encodeURIComponent(pin.pin)}>Edit and history</Link></td>
        </tr>)}</tbody>
      </table></div>}
  </main>;
}
