import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountFlowForm } from "@/components/account/account-flow-form";
import { PasswordSignInForm } from "@/components/account/password-sign-in-form";
import { Icon } from "@/components/ui/icon";
import { safeNext } from "@/lib/account/customer-api";
import { customerProfile } from "@/lib/account/customer-session-actions";

type Mode = "signin" | "signin-otp" | "signup" | "reset" | "change";
const copy: Record<Mode, [string, string]> = {
  signin: ["Welcome back", ""],
  "signin-otp": ["Welcome back", "We will send a one-time code to your mobile number."],
  signup: ["Create your Palace account", "Verify your mobile number, create a password, then add your name and email."],
  reset: ["Reset your password", "Verify your mobile number with an OTP, then choose a new password."],
  change: ["Change your password", "For your security, we will send an OTP to your mobile number first."],
};

export async function CustomerAuthCard({ mode, next: requested }: { mode: Mode; next?: string }) {
  const next = safeNext(requested);
  // A fully set-up shopper skips the forms; one part-way through creating an account stays to finish it.
  const profile = mode === "reset" ? null : await customerProfile();
  if (mode === "change" && !profile) redirect("/account/sign-in?next=/account/password");
  if (mode !== "change" && profile?.hasPassword && profile.profileComplete) redirect(next);
  const keep = next === "/account" ? "" : "next=" + encodeURIComponent(next);
  const href = (path: string, extra = "") => path + ([extra, keep].filter(Boolean).length ? "?" + [extra, keep].filter(Boolean).join("&") : "");
  const signUp = mode === "signup";
  const [title, intro] = copy[mode];

  return <main className="sf-main sf-auth">
    <section className="sf-auth-card" aria-labelledby="sf-auth-title">
      {mode !== "reset" && mode !== "change" && <div className="sf-auth-tabs" role="navigation" aria-label="Account">
        <Link href={href("/account/sign-in")} aria-current={signUp ? undefined : "page"}>Sign in</Link>
        <Link href={href("/account/sign-up")} aria-current={signUp ? "page" : undefined}>Create account</Link>
      </div>}
      <h1 id="sf-auth-title">{title}</h1>
      {intro ? <p className="sf-auth-intro">{intro}</p> : <div className="sf-auth-gap" />}
      {mode === "signin"
        ? <PasswordSignInForm next={next} otpHref={href("/account/sign-in", "method=otp")} forgotHref={href("/account/forgot-password")} />
        : <AccountFlowForm flow={mode === "signin-otp" ? "signin" : mode === "change" ? "reset" : mode} next={next}
          mobile={mode === "change" ? profile?.mobile : undefined} />}
      {mode === "signin-otp" && <p className="sf-auth-switch"><Link href={href("/account/sign-in")}>Sign in with password instead</Link></p>}
      {mode !== "signin" && <p className="sf-auth-note"><Icon name="lock" size={16} />Your mobile number is verified by OTP and used only to secure your account.</p>}
      {mode === "change" ? <p className="sf-auth-switch"><Link href="/account">Back to Account Settings</Link></p> : <p className="sf-auth-switch">
        {mode === "reset" ? "Remembered your password?" : signUp ? "Already have an account?" : "New to Kuberangold Palace?"}{" "}
        <Link href={href(signUp || mode === "reset" ? "/account/sign-in" : "/account/sign-up")}>
          {signUp || mode === "reset" ? "Sign in" : "Create an account"}</Link>
      </p>}
    </section>
  </main>;
}
