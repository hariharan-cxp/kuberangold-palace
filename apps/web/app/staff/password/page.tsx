import { redirect } from "next/navigation";
import { StaffNav } from "@/components/staff/staff-nav";
import { StaffPasswordForm } from "@/components/staff/staff-password-form";
import { currentStaff } from "@/lib/staff/staff-access";

export const metadata = { title: "Change password" };

export default async function StaffPasswordPage() {
  const member = await currentStaff();
  if (!member) redirect("/staff/sign-in");
  return <main className="palace-commerce page-width">
    {!member.mustChangePassword && <StaffNav />}
    <h1>{member.mustChangePassword ? "Set your password" : "Change password"}</h1>
    {member.mustChangePassword
      ? <p>You signed in with a temporary password from an Admin. Choose your own password to continue.</p>
      : <p>Changing your password signs you out on your other devices.</p>}
    <StaffPasswordForm temporary={member.mustChangePassword} />
  </main>;
}
