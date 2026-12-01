import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Staff sign-in" };

export default function StaffSignIn() {
  return (
    <main className="page-width sign-in">
      <Link className="back-link" href="/">← Back to Palace</Link>
      <h1>Staff sign-in</h1>
      <p>This entry point is for Palace staff. Staff sign-in will be available when account setup is complete.</p>
    </main>
  );
}
