import Link from "next/link";
import { AddStaffForm } from "@/components/staff/add-staff-form";
import { StaffNav } from "@/components/staff/staff-nav";
import { TeamMemberActions } from "@/components/staff/team-member-actions";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { StaffRole, StaffTeamMember } from "@/lib/staff/types";

export const metadata = { title: "Team" };
const day = (value: string) => new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

export default async function StaffTeamPage({ searchParams }: { searchParams: Promise<{ new?: string; added?: string }> }) {
  const me = await requireStaffPage("staff.manage");
  const view = await searchParams;
  const [team, roles] = await Promise.all([
    fetchPageData<StaffTeamMember[]>("/staff-api/team", true), fetchPageData<StaffRole[]>("/staff-api/roles", true),
  ]);
  return <main className="palace-commerce page-width">
    <StaffNav />
    <div className="palace-title-row"><h1>Team</h1><Link href="?new=1">Add staff member</Link></div>
    <p>Palace always keeps at least one active Admin. Deactivating someone signs them out everywhere.</p>
    {view.added && <p role="status">{view.added} added. Share the temporary password privately; they&apos;ll set their own when they first sign in.</p>}
    {view.new && <section aria-labelledby="add-staff"><h2 id="add-staff">Add staff member</h2><AddStaffForm roles={roles} /></section>}
    <div className="palace-table"><table>
      <thead><tr><th>Staff</th><th>Role</th><th>Status</th><th>Added</th><th>Actions</th></tr></thead>
      <tbody>{team.map((member) => <tr key={member.reference} className={member.active ? undefined : "palace-muted-row"}>
        <td><strong>{member.fullName ?? member.email}</strong><br /><small>{member.reference} · {member.email}</small></td>
        <td>{member.roleName}</td>
        <td>{!member.active ? "Deactivated" : member.mustChangePassword ? "Waiting for first sign-in" : "Active"}</td>
        <td>{day(member.createdAt)}<br /><small>by {member.createdBy ?? "—"}</small></td>
        <td><TeamMemberActions member={member} roles={roles} self={member.email === me.email} /></td>
      </tr>)}</tbody>
    </table></div>
  </main>;
}
