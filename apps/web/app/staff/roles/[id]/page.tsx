import Link from "next/link";
import { RoleDeleteForm, RoleEditor, RoleResetForm } from "@/components/staff/role-editor";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { StaffPermissionView, StaffRole, StaffRoleEvent } from "@/lib/staff/types";

export const metadata = { title: "Edit role" };
const when = (value: string) => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const events: Record<StaffRoleEvent["type"], string> = { created: "Created", updated: "Updated", reset: "Reset to default", deleted: "Deleted" };

export default async function StaffRolePage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; reset?: string }>;
}) {
  await requireStaffPage("staff.manage");
  const [{ id }, view] = await Promise.all([params, searchParams]);
  const [{ role, events: history }, permissions] = await Promise.all([
    fetchPageData<{ role: StaffRole; events: StaffRoleEvent[] }>("/staff-api/roles/" + encodeURIComponent(id), true),
    fetchPageData<StaffPermissionView[]>("/staff-api/permissions", true),
  ]);
  const label = new Map(permissions.map((p) => [p.key, p.label]));
  return <main className="palace-commerce page-width">
    <StaffNav />
    <p><Link href="/staff/roles">← Roles</Link></p>
    <h1>{role.name}</h1>
    <p>{role.staffCount} active staff · {role.seeded ? "Ready-made role" : "Custom role"}</p>
    {view.saved && <p role="status">Role saved. Staff with this role have the new permissions now.</p>}
    {view.reset && <p role="status">Role reset to its default permissions.</p>}
    {role.admin ? <p>The Admin role always has every permission and can&apos;t be changed.</p> : <>
      <RoleEditor key={role.updatedAt} role={role} permissions={permissions} />
      <div className="palace-inline">{role.seeded ? <RoleResetForm role={role} /> : <RoleDeleteForm role={role} />}</div>
    </>}
    <h2>History</h2>
    {history.length === 0 ? <p>No changes yet.</p> : <div className="palace-table"><table>
      <thead><tr><th>When</th><th>Change</th><th>Permissions</th><th>Reason</th><th>By</th></tr></thead>
      <tbody>{history.map((event, index) => <tr key={index}>
        <td>{when(event.createdAt)}</td><td>{events[event.type]}</td>
        <td>{event.permissions.map((p) => label.get(p) ?? p).join(", ") || "None"}</td><td>{event.reason}</td><td>{event.staffEmail ?? "—"}</td>
      </tr>)}</tbody>
    </table></div>}
  </main>;
}
