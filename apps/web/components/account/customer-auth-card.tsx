import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { customerProfile } from "@/lib/account/customer-session-actions";
import { OtpSignInForm } from "@/components/account/otp-sign-in-form";

export async function CustomerAuthCard({ signUp = false }: { signUp?: boolean }) {
  if (await customerProfile()) redirect("/account");

  return <main className="sf-main sf-auth">
    <section className="sf-auth-card" aria-labelledby="sf-auth-title">
      <Image className="sf-auth-logo" src="/brand/header-footer/header-full-640w.png" alt="" width={180} height={32} />
      <div className="sf-auth-tabs" role="navigation" aria-label="Account">
        <Link href="/account/sign-in" aria-current={signUp ? undefined : "page"}>Sign in</Link>
        <Link href="/account/sign-up" aria-current={signUp ? "page" : undefined}>Create account</Link>
      </div>
      <h1 id="sf-auth-title">{signUp ? "Create your Palace account" : "Welcome back"}</h1>
      <p className="sf-auth-intro">{signUp
        ? "Join with your mobile number. We will send a one-time code to verify it."
        : "Sign in with your mobile number. We will send you a one-time code."}</p>
      <OtpSignInForm signUp={signUp} />
      <p className="sf-auth-note"><Icon name="lock" size={16} />Your number is used only to secure your account.</p>
      <p className="sf-auth-switch">
        {signUp ? "Already have an account?" : "New to Kuberangold Palace?"}{" "}
        <Link href={signUp ? "/account/sign-in" : "/account/sign-up"}>{signUp ? "Sign in" : "Create an account"}</Link>
      </p>
    </section>
  </main>;
}
