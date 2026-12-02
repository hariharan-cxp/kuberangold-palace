import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountFlowForm } from "@/components/account/account-flow-form";
import { PasswordSignInForm } from "@/components/account/password-sign-in-form";
import { afterSignIn, safeNext } from "@/lib/account/customer-api";
import { customerProfile } from "@/lib/account/customer-session-actions";

type Mode = "signin" | "signin-otp" | "signup" | "reset" | "change";
const copy: Record<Mode, [string, string]> = {
  signin: ["Welcome back", "Sign in to your Kuberangold Palace account"],
  "signin-otp": ["Sign in with OTP", "We will send a one-time code to your mobile number."],
  signup: ["Sign up", "Create your Kuberangold Palace account."],
  reset: ["Reset your password", "Verify your mobile number with an OTP, then choose a new password."],
  change: ["Change your password", "For your security, we will send an OTP to your mobile number first."],
};

/** The one centred card for sign-in, signup and password reset. */
export async function CustomerAuthCard({ mode, next: requested }: { mode: Mode; next?: string }) {
  const next = safeNext(requested);
  // A fully set-up shopper skips the forms; one part-way through creating an account stays to finish it.
  const profile = mode === "reset" ? null : await customerProfile();
  if (mode === "change" && !profile) redirect("/account/sign-in?next=/account/password");
  if (mode !== "change" && profile?.hasPassword && profile.profileComplete) redirect(next);
  const keep = next === afterSignIn ? "" : "next=" + encodeURIComponent(next);
  const href = (path: string, extra = "") => path + ([extra, keep].filter(Boolean).length ? "?" + [extra, keep].filter(Boolean).join("&") : "");
  const [title, intro] = copy[mode];
  const footer: [string, string, string] | null =
    mode === "signup" ? ["Already have an account with us?", "/account/sign-in", "Sign in"]
      : mode === "change" ? null
        : mode === "reset" ? ["Remembered your password?", "/account/sign-in", "Sign in"]
          : ["New to Kuberangold Palace?", "/account/sign-up", "Create an account"];

  return <main className="sf-main sf-auth">
    <section className="sf-auth-card" aria-labelledby="sf-auth-title">
      {mode === "signin" ? <>
        <h1 id="sf-auth-title">{title}</h1>
        <p className="sf-auth-intro">{intro}</p>
        <PasswordSignInForm next={next} otpHref={href("/account/sign-in", "method=otp")} forgotHref={href("/account/forgot-password")} />
      </> : <AccountFlowForm flow={mode === "signin-otp" ? "signin" : mode === "change" ? "reset" : mode} next={next}
        mobile={mode === "change" ? profile?.mobile : undefined} title={title} intro={intro} />}
      <p className="sf-auth-or"><span>or</span></p>
      {footer
        ? <p className="sf-auth-switch">{footer[0]} <Link href={href(footer[1])}>{footer[2]}</Link></p>
        : <p className="sf-auth-switch"><Link href="/account">Back to Account Settings</Link></p>}
      {mode === "signin-otp" && <p className="sf-auth-switch sf-auth-switch--second"><Link href={href("/account/sign-in")}>Sign in with password</Link></p>}
    </section>
  </main>;
}
