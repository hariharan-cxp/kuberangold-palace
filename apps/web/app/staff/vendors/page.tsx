import Link from "next/link";
import { StaffNav } from "@/components/staff/staff-nav";
import { VendorActiveForm, VendorEditor } from "@/components/staff/vendor-editor";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { when } from "@/lib/stock/stock-labels";
import type { Vendor, VendorEvent } from "@/lib/stock/types";

export const metadata = { title: "Vendors" };
const events: Record<VendorEvent["type"], string> = { created: "Added", updated: "Details changed", deactivated: "Deactivated", reactivated: "Reactivated" };
const statuses: [string, string][] = [["", "All"], ["active", "Active"], ["inactive", "Inactive"]];

/** Suppliers Palace buys stock from. Vendors are deactivated, never deleted, so past receipts keep their source. */
export default async function StaffVendorsPage({ searchParams }: { searchParams: Promise<{ query?: string; status?: string; vendor?: string; new?: string; saved?: string }> }) {
  await requireStaffPage("vendors.manage");
  const view = await searchParams;
  const vendors = await fetchPageData<Vendor[]>(`/staff-api/vendors?query=${encodeURIComponent(view.query ?? "")}&status=${encodeURIComponent(view.status ?? "")}`, true);
  const detail = view.vendor ? await fetchPageData<{ vendor: Vendor; events: VendorEvent[] }>("/staff-api/vendors/" + encodeURIComponent(view.vendor), true) : undefined;
  return <main className="palace-commerce page-width">
    <StaffNav />
    <div className="palace-title-row"><h1>Vendors</h1><Link href="?new=1">Add vendor</Link></div>
    <p>Suppliers Palace buys stock from. Choose one when you record a stock receipt.</p>
    {view.saved && <p role="status">Vendor saved.</p>}
    {view.new && <section aria-labelledby="new-vendor"><h2 id="new-vendor">Add vendor</h2><VendorEditor /></section>}
    {detail && <section aria-labelledby="vendor-title">
      <h2 id="vendor-title">{detail.vendor.name} <small>{detail.vendor.reference}{detail.vendor.active ? "" : " · Deactivated"}</small></h2>
      <p>{detail.vendor.receiptCount} stock receipt{detail.vendor.receiptCount === 1 ? "" : "s"} ·{" "}
        <Link href={"/staff/stock-receipts?query=" + encodeURIComponent(detail.vendor.name)}>See receipts</Link></p>
      <VendorEditor key={detail.vendor.version} vendor={detail.vendor} />
      <VendorActiveForm vendor={detail.vendor} />
      <h3>History</h3>
      <ul className="palace-history">{detail.events.map((e, i) => <li key={i}>{when(e.createdAt)} · {events[e.type]} by {e.staffEmail}</li>)}</ul>
    </section>}
    <form className="palace-filters" role="search">
      <label>Search<input name="query" defaultValue={view.query} placeholder="Name, KP-VEN number, GSTIN or city" /></label>
      <label>Status<select name="status" defaultValue={view.status ?? ""}>{statuses.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <button>Search</button>
    </form>
    {vendors.length === 0 ? <p>No vendors yet. Add the suppliers you buy stock from.</p> : <div className="palace-table"><table>
      <thead><tr><th>Vendor</th><th>GSTIN</th><th>Contact</th><th>City</th><th>Receipts</th><th>Status</th><th></th></tr></thead>
      <tbody>{vendors.map((v) => <tr key={v.id} className={v.active ? undefined : "palace-muted-row"}>
        <td><strong>{v.name}</strong><br /><small>{v.reference}</small></td><td><code>{v.gstin ?? "—"}</code></td>
        <td>{v.contactPerson ?? "—"}{v.phone ? <><br /><small>{v.phone}</small></> : null}</td><td>{v.city ?? "—"}</td>
        <td>{v.receiptCount}</td><td>{v.active ? "Active" : "Deactivated"}</td>
        <td><Link href={"?vendor=" + v.reference}>Edit</Link></td>
      </tr>)}</tbody>
    </table></div>}
  </main>;
}
