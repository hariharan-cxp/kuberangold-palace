import Link from "next/link";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import type { StaffProduct } from "@/lib/catalog/types";
import { can, requireStaffPage } from "@/lib/staff/staff-access";

const sections: [string, string, string, string][] = [
  ["catalog.manage", "/staff/products", "Products", "Create and publish products, prices and stock."],
  ["catalog.manage", "/staff/collections", "Collections", "Group and order published products."],
  ["stock.adjust|stock.receive|catalog.manage", "/staff/stock", "Stock", "Stock on hand, history and adjustments."],
  ["stock.receive|vendors.manage", "/staff/stock-receipts", "Stock receipts", "Record goods received from vendors."],
  ["vendors.manage", "/staff/vendors", "Vendors", "Suppliers Palace buys stock from."],
  ["orders.view", "/staff/orders", "Orders", "Release, pack, dispatch and track orders. Cancel before dispatch."],
  ["orders.view", "/staff/returns", "Returns", "Approve returns, record pickup and inspect returned items."],
  ["orders.view", "/staff/refunds", "Refunds", "Follow refunds, retry failed ones and record bank transfers."],
  ["payments.approve", "/staff/payments", "Payments", "Verify Manual payments against the bank statement."],
  ["shipping.manage", "/staff/shipping", "Shipping", "Delivery PIN codes and fees."],
  ["customers.view", "/staff/customers", "Customers", "Customers and their KuberanGold link."],
  ["staff.manage", "/staff/team", "Team", "Add staff, change roles, deactivate accounts."],
  ["staff.manage", "/staff/roles", "Roles", "Choose what each role can do."],
  ["settings.manage", "/staff/settings", "Settings", "Bank details for Manual payment and seller details for invoices."],
];

/** The staff home: what this staff member's role lets them do, and catalog queues for catalog staff. */
export default async function StaffDashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string; password?: string }> }) {
  const member = await requireStaffPage();
  const view = await searchParams;
  const products = can(member, "catalog.manage") ? await fetchPageData<StaffProduct[]>("/catalog/staff/products", true) : null;
  const queues = products && [
    { title: "Draft products", href: "status=draft", size: products.filter((p) => p.status === "draft").length },
    { title: "Published products", href: "status=published", size: products.filter((p) => p.status === "published").length },
    { title: "Products needing stock", href: "stock=attention", size: products.filter((p) => p.status === "published" && p.variants.some((v) => v.stock === 0)).length },
  ];
  const awaiting = can(member, "payments.approve") ? (await fetchPageData<{ awaiting: number }>("/staff-api/payments/summary", true)).awaiting : 0;
  const orders = can(member, "orders.view") ? await fetchPageData<{ ready: number; pack: number; dispatch: number; problems: number }>("/staff-api/orders/summary", true) : null;
  const returns = can(member, "orders.view") ? await fetchPageData<{ requested: number; approved: number; picked_up: number }>("/staff-api/returns/summary", true) : null;
  const refunds = can(member, "orders.view") ? await fetchPageData<{ pending: number; failed: number; needed: number }>("/staff-api/refunds/summary", true) : null;
  const ready = can(member, "orders.release") ? orders?.ready ?? 0 : 0;
  const fulfilment = orders && [
    { title: "Ready to pack", href: "/staff/orders?stage=pack", size: orders.pack },
    { title: "Ready to dispatch", href: "/staff/orders?stage=dispatch", size: orders.dispatch },
    { title: "Delivery problems", href: "/staff/orders?stage=problems", size: orders.problems },
    { title: "Returns awaiting action", href: "/staff/returns", size: (returns?.requested ?? 0) + (returns?.approved ?? 0) + (returns?.picked_up ?? 0) },
    { title: "Refunds failed", href: "/staff/refunds?state=failed", size: refunds?.failed ?? 0 },
  ];
  const mine = sections.filter(([anyOf]) => anyOf.split("|").some((p) => can(member, p)));
  return <main className="palace-commerce page-width">
    <StaffNav />
    <h1>Welcome, {member.fullName ?? member.email}</h1>
    <p>{member.reference} · {member.roleName}</p>
    {view.denied && <p role="alert">Your role doesn&apos;t include that page. Ask an Admin if you need access.</p>}
    {view.password && <p role="status">Your password has been changed.</p>}
    {ready > 0 && <p className="palace-attention"><Link href="/staff/orders?stage=ready">{ready} paid order{ready === 1 ? "" : "s"} ready to release for packing</Link></p>}
    {awaiting > 0 && <p className="palace-attention"><Link href="/staff/payments">{awaiting} Manual payment{awaiting === 1 ? "" : "s"} awaiting verification</Link></p>}
    {fulfilment && <div className="palace-queues">
      {fulfilment.map(({ title, href, size }) => <Link href={href} key={href}><strong>{size}</strong>{title}</Link>)}
    </div>}
    {queues && <div className="palace-queues">
      {queues.map(({ title, href, size }) => <Link href={"/staff/products?" + href} key={href}><strong>{size}</strong>{title}</Link>)}
    </div>}
    {mine.length === 0 ? <p>Your role doesn&apos;t include any sections yet. Ask an Admin to update it.</p>
      : <ul className="palace-staff-sections">
        {mine.map(([, href, title, text]) => <li key={href}><Link href={href}><strong>{title}</strong><span>{text}</span></Link></li>)}
      </ul>}
  </main>;
}
