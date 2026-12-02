import Link from "next/link";
import { RoleEditor } from "@/components/staff/role-editor";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { StaffPermissionView, StaffRole } from "@/lib/staff/types";

export const metadata = { title: "Roles" };

export default async function StaffRolesPage({ searchParams }: { searchParams: Promise<{ new?: string; deleted?: string }> }) {
  await requireStaffPage("staff.manage");
  const view = await searchParams;
  const [roles, permissions] = await Promise.all([
    fetchPageData<StaffRole[]>("/staff-api/roles", true), fetchPageData<StaffPermissionView[]>("/staff-api/permissions", true),
  ]);
  const label = new Map(permissions.map((p) => [p.key, p.label]));
  return <main className="palace-commerce page-width">
    <StaffNav />
    <div className="palace-title-row"><h1>Roles</h1><Link href="?new=1">New role</Link></div>
    <p>Each staff member has one role. Admin always has every permission. Ready-made roles can be edited and reset to their defaults.</p>
    {view.deleted && <p role="status">Role deleted.</p>}
    {view.new && <section aria-labelledby="new-role"><h2 id="new-role">New role</h2><RoleEditor permissions={permissions} /></section>}
    <div className="palace-table"><table>
      <thead><tr><th>Role</th><th>Permissions</th><th>Staff</th><th></th></tr></thead>
      <tbody>{roles.map((role) => <tr key={role.id}>
        <td><strong>{role.name}</strong><br /><small>{role.description}</small></td>
        <td>{role.admin ? "Every permission" : role.permissions.length === 0 ? "None" : role.permissions.map((p) => label.get(p) ?? p).join(", ")}
          {role.changedFromDefault && <><br /><small>Changed from default</small></>}</td>
        <td>{role.staffCount}</td>
        <td>{role.admin ? <small>Can&apos;t be changed</small> : <Link href={"/staff/roles/" + role.id}>Edit</Link>}</td>
      </tr>)}</tbody>
    </table></div>
  </main>;
}
