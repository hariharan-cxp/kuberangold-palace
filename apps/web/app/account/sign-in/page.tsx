import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Customer sign-in" };

export default function CustomerSignIn() {
  return (
    <main className="page-width sign-in">
      <Link className="back-link" href="/">← Back to Palace</Link>
      <h1>Customer sign-in</h1>
      <p>Palace customer accounts and Sign in with Kuberangold will be available when account setup is complete.</p>
    </main>
  );
}
