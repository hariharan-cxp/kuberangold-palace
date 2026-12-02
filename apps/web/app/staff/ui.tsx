import Link from "next/link";
import { signOut } from "./actions";

export function StaffNav() {
  return <nav className="palace-inline palace-staff-nav" aria-label="Staff navigation">
    <Link href="/staff">Overview</Link><Link href="/staff/products">Products</Link><Link href="/staff/collections">Collections</Link>
    <form action={signOut}><button>Sign out</button></form>
  </nav>;
}
