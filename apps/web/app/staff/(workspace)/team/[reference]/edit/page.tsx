import { notFound, redirect } from "next/navigation";
import { ChangeRoleForm } from "@/components/staff/team-member-forms";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { StaffRole, StaffTeamMember } from "@/lib/staff/types";

export const metadata = { title: "Change role" };

export default async function EditStaffPage({ params }: { params: Promise<{ reference: string }> }) {
  const me = await requireStaffPage("staff.manage");
  const { reference } = await params;
  const [team, roles] = await Promise.all([fetchPageData<StaffTeamMember[]>("/staff-api/team", true), fetchPageData<StaffRole[]>("/staff-api/roles", true)]);
  const member = team.find((m) => m.reference === reference);
  if (!member) notFound();
  if (member.email === me.email || !member.active) redirect("/staff/team/" + reference);
  const name = member.fullName ?? member.email;
  return <>
    <PageHeader title={"Change role: " + name} back={{ href: "/staff/team/" + reference, label: name }} meta={`${member.email} · ${reference}`} />
    <ChangeRoleForm reference={reference} roles={roles} current={member.roleId} />
  </>;
}
