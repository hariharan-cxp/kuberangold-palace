import Link from "next/link";
import { can, currentStaff } from "@/lib/staff/staff-access";
import { staffSignOut } from "@/lib/staff/staff-actions";

const links: [string, string, string[]][] = [
  ["/staff", "Overview", []],
  ["/staff/products", "Products", ["catalog.manage"]],
  ["/staff/collections", "Collections", ["catalog.manage"]],
  ["/staff/stock", "Stock", ["stock.adjust", "stock.receive", "catalog.manage"]],
  ["/staff/stock-receipts", "Stock receipts", ["stock.receive", "vendors.manage"]],
  ["/staff/vendors", "Vendors", ["vendors.manage"]],
  ["/staff/orders", "Orders", ["orders.view"]],
  ["/staff/returns", "Returns", ["orders.view"]],
  ["/staff/refunds", "Refunds", ["orders.view"]],
  ["/staff/payments", "Payments", ["payments.approve"]],
  ["/staff/shipping", "Shipping", ["shipping.manage"]],
  ["/staff/customers", "Customers", ["customers.view"]],
  ["/staff/team", "Team", ["staff.manage"]],
  ["/staff/roles", "Roles", ["staff.manage"]],
  ["/staff/settings", "Settings", ["settings.manage"]],
];

/** Staff navigation: only the sections the signed-in staff member's role allows, plus who is signed in. */
export async function StaffNav() {
  const member = await currentStaff();
  return <nav className="palace-inline palace-staff-nav" aria-label="Staff navigation">
    {member && links.filter(([, , anyOf]) => anyOf.length === 0 || anyOf.some((p) => can(member, p)))
      .map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
    <span className="palace-staff-who">
      {member && <>{member.fullName ?? member.email} · {member.roleName} · <Link href="/staff/password">Change password</Link></>}
      <form action={staffSignOut}><button>Sign out</button></form>
    </span>
  </nav>;
}
