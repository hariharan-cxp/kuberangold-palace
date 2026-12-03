import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { StaffPermissionView, StaffRole } from "@/lib/staff/types";

export const metadata = { title: "Compare roles" };

/** Every permission down the side and every role across the top, so what one role can do that another can't is visible at once. */
export default async function CompareRolesPage() {
  await requireStaffPage("staff.manage");
  const [roles, permissions] = await Promise.all([fetchPageData<StaffRole[]>("/staff-api/roles", true),
    fetchPageData<StaffPermissionView[]>("/staff-api/permissions", true)]);
  const ordered = [...roles].sort((a, b) => Number(b.admin) - Number(a.admin) || Number(b.seeded) - Number(a.seeded) || a.name.localeCompare(b.name));
  const groups = [...new Set(permissions.map((p) => p.group))];
  const has = (r: StaffRole, key: string) => r.admin || r.permissions.includes(key);
  return <>
    <PageHeader title="Compare roles" back={{ href: "/staff/roles", label: "Roles" }} meta="What each role can do. Open a role to change it." />
    <div className="ws-card ws-role-matrix-wrap">
      <table className="ws-role-matrix">
        <caption className="ws-visually-hidden">Permissions by role</caption>
        <thead><tr><th scope="col">Permission</th>{ordered.map((r) => <th key={r.id} scope="col">
          <Link className="ws-link" href={"/staff/roles/" + r.id}>{r.name}</Link>
          <small>{r.admin ? "All" : `${r.permissions.length} of ${permissions.length}`} · {r.staffCount} staff</small></th>)}</tr></thead>
        {groups.map((g) => <tbody key={g}>
          <tr className="ws-role-group"><th scope="rowgroup" colSpan={ordered.length + 1}>{g}</th></tr>
          {permissions.filter((p) => p.group === g).map((p) => <tr key={p.key}>
            <th scope="row">{p.label}</th>
            {ordered.map((r) => <td key={r.id}>{has(r, p.key)
              ? <Check aria-label="Yes" className="ws-role-yes" /> : <Minus aria-label="No" className="ws-role-no" />}</td>)}
          </tr>)}
        </tbody>)}
      </table>
    </div>
  </>;
}
