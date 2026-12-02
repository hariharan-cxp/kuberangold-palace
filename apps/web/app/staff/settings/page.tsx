import { SettingsForm } from "@/components/staff/settings-form";
import { StaffNav } from "@/components/staff/staff-nav";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { PalaceSetting, PalaceSettingEvent } from "@/lib/staff/payment-review-types";
import { when } from "@/lib/stock/stock-labels";
import { fetchPageData, fetchPalaceApi } from "@/lib/api/palace-api";

export const metadata = { title: "Settings" };
const labels: Record<string, string> = {
  "manual_payment.enabled": "Manual payment on/off", "manual_payment.account_name": "Account name", "manual_payment.account_number": "Account number",
  "manual_payment.ifsc": "IFSC", "manual_payment.bank_name": "Bank", "manual_payment.branch": "Branch", "manual_payment.upi_id": "UPI ID",
  "seller.legal_name": "Seller legal name", "seller.address": "Seller address", "seller.state": "Seller state", "seller.gstin": "Seller GSTIN", "seller.pan": "Seller PAN",
};

export default async function StaffSettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireStaffPage("settings.manage");
  const view = await searchParams;
  const { settings, events } = await fetchPageData<{ settings: PalaceSetting[]; events: PalaceSettingEvent[] }>("/staff-api/settings", true);
  const states = await fetchPalaceApi<string[]>("/customer-api/addresses/states");
  const values = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  return <main className="palace-commerce page-width">
    <StaffNav />
    <h1>Settings</h1>
    <p>Store settings. Only Admin can change them, and every change is recorded.</p>
    {view.saved && <p role="status">Settings saved.</p>}
    <SettingsForm key={settings.map((s) => s.updatedAt).join()} values={values} states={states} />
    <h2>History</h2>
    {events.length === 0 ? <p>No changes yet.</p> : <div className="palace-table"><table>
      <thead><tr><th>When</th><th>Setting</th><th>From</th><th>To</th><th>Reason</th><th>By</th></tr></thead>
      <tbody>{events.map((e, i) => <tr key={i}>
        <td>{when(e.createdAt)}</td><td>{labels[e.key] ?? e.key}</td><td>{e.previous || "—"}</td><td>{e.value || "—"}</td><td>{e.reason}</td><td>{e.staffEmail}</td>
      </tr>)}</tbody>
    </table></div>}
  </main>;
}
