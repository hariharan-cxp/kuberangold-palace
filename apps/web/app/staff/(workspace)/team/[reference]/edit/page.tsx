import { notFound } from "next/navigation";
import { ChangeRoleForm } from "@/components/staff/team-member-forms";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { StaffRole, StaffTeamMember } from "@/lib/staff/types";

export const metadata = { title: "Edit staff member" };

export default async function EditStaffPage({ params }: { params: Promise<{ reference: string }> }) {
  const me = await requireStaffPage("staff.manage");
  const { reference } = await params;
  const [team, roles] = await Promise.all([fetchPageData<StaffTeamMember[]>("/staff-api/team", true), fetchPageData<StaffRole[]>("/staff-api/roles", true)]);
  const member = team.find((m) => m.reference === reference);
  if (!member) notFound();
  const self = member.email === me.email;
  const name = member.fullName ?? member.email;
  return <>
    <PageHeader title={"Edit " + name} back={{ href: "/staff/team/" + reference, label: name }} meta={`${member.email} · ${reference}`} />
    <ChangeRoleForm reference={reference} roles={roles} current={member.roleId} name={member.fullName ?? ""} canChangeRole={!self && member.active}
      roleNote={self ? `You're ${member.roleName}. Another Admin can change your role.` : `${member.roleName}. Reactivate them to change their role.`} />
  </>;
}
