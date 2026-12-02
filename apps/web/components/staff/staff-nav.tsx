import Link from "next/link";
import { staffSignOut } from "@/lib/staff/staff-actions";

export function StaffNav() {
  return <nav className="palace-inline palace-staff-nav" aria-label="Staff navigation">
    <Link href="/staff">Overview</Link><Link href="/staff/products">Products</Link><Link href="/staff/collections">Collections</Link>
    <Link href="/staff/shipping">Shipping</Link><Link href="/staff/customers">Customers</Link>
    <form action={staffSignOut}><button>Sign out</button></form>
  </nav>;
}
