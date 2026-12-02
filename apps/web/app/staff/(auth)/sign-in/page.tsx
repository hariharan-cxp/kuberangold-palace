import { BrandLogo } from "@/components/workspace/brand";
import { redirect } from "next/navigation";
import { StaffSignInForm } from "@/components/staff/staff-sign-in-form";
import { currentStaff } from "@/lib/staff/staff-access";

export const metadata = { title: "Sign in" };

export default async function StaffSignInPage() {
  if (await currentStaff()) redirect("/staff");
  return <div className="ws-auth-card">
    <div className="ws-auth-brand"><BrandLogo width={200} priority /><span>Staff workspace</span></div>
    <div className="ws-auth-head"><h1>Staff sign-in</h1><p>Sign in with the work email an Admin added you with.</p></div>
    <StaffSignInForm />
    <p className="ws-auth-foot">Forgot your password? Ask an Admin to set a temporary one.</p>
  </div>;
}
