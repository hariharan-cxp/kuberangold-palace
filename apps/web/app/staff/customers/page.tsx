import Link from "next/link";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Customers" };

type CustomerLinkRow = {
  customerId: string; mobile: string; joinedAt: string; status: string; kuberangoldCustomerId?: string | null;
  conflictingCustomerId?: string | null; attempts?: number | null; lastError?: string | null; checkedAt?: string | null; nextCheckAt?: string | null;
};
const statuses: [string, string][] = [["", "All"], ["linked", "Linked"], ["no_match", "No match"], ["ineligible", "Ineligible"],
  ["retry_pending", "Retry pending"], ["conflict", "Conflict"], ["not_checked", "Not checked"]];
const when = (value?: string | null) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : "—";

/** Read-only support view of KuberanGold link outcomes. Conflicts need manual resolution before wallet payments launch. */
export default async function StaffCustomersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaffPage("customers.view");
  const { status = "" } = await searchParams;
  const rows = await fetchPageData<CustomerLinkRow[]>("/staff-api/customers?status=" + encodeURIComponent(status), true);
  return <main className="palace-commerce page-width">
    <StaffNav />
    <h1>Customers</h1>
    <p>Palace customers and their KuberanGold account link. Mobile numbers are masked.</p>
    <nav className="palace-inline" aria-label="Filter by link status">
      {statuses.map(([value, label]) => <Link key={value} href={value ? "?status=" + value : "?"} aria-current={status === value ? "page" : undefined}>{label}</Link>)}
    </nav>
    {rows.length === 0 ? <p>No customers match this filter.</p> : <div className="palace-table"><table>
      <thead><tr><th>Mobile</th><th>Joined</th><th>Link status</th><th>KuberanGold ID</th><th>Last check</th><th>Next check</th><th>Detail</th></tr></thead>
      <tbody>{rows.map((row) => <tr key={row.customerId}>
        <td>{row.mobile}</td><td>{when(row.joinedAt)}</td><td>{statuses.find(([value]) => value === row.status)?.[1] ?? row.status}</td>
        <td><code>{row.kuberangoldCustomerId ?? row.conflictingCustomerId ?? "—"}</code></td>
        <td>{when(row.checkedAt)}</td><td>{row.status === "conflict" ? "Staff review" : when(row.nextCheckAt)}</td>
        <td>{row.lastError ?? ""}</td>
      </tr>)}</tbody>
    </table></div>}
  </main>;
}
