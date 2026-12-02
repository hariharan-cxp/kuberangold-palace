import { BrandLogo } from "@/components/workspace/brand";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { StaffPasswordForm } from "@/components/staff/staff-password-form";
import { currentStaff } from "@/lib/staff/staff-access";

export const metadata = { title: "Change password" };

export default async function StaffPasswordPage() {
  const member = await currentStaff();
  if (!member) redirect("/staff/sign-in");
  return <div className="ws-auth-card">
    {!member.mustChangePassword && <Link className="ws-back" href="/staff"><ChevronLeft aria-hidden />Back to workspace</Link>}
    <div className="ws-auth-brand"><BrandLogo width={200} priority /><span>Staff workspace</span></div>
    <div className="ws-auth-head">
      <h1>{member.mustChangePassword ? "Set your password" : "Change password"}</h1>
      <p>{member.mustChangePassword ? "You signed in with a temporary password from an Admin. Choose your own password to continue."
        : "Changing your password signs you out on your other devices."}</p>
    </div>
    <StaffPasswordForm temporary={member.mustChangePassword} />
  </div>;
}
