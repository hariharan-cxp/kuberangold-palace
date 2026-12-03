import Link from "next/link";
import { Card, DescriptionList, DetailLayout, Note } from "@/components/workspace/card";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { CustomerLinkCheck } from "@/components/staff/customer-link-check";
import type { StaffCustomerDetail } from "@/lib/staff/customer-types";
import type { StaffOrderRow } from "@/lib/staff/order-types";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { linkStatuses, orderStatus } from "@/lib/staff/status";
import { day, when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Customer" };
const linkNotes: Record<string, string> = {
  linked: "Can pay from their KuberanGold Wallet.", conflict: "This mobile matches more than one KuberanGold account. Resolve it manually before they can use the wallet.",
  retry_pending: "The last check failed; Palace retries automatically.", no_match: "No KuberanGold account uses this mobile number.",
  ineligible: "A KuberanGold account exists but can't be linked yet (for example KYC incomplete).", not_checked: "Not checked yet.",
};

/** One customer: profile, order summary, saved addresses, account status and the KuberanGold link (with Check again). */
export default async function StaffCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const member = await requireStaffPage("customers.view");
  const { id } = await params;
  const detail = await fetchPageData<StaffCustomerDetail>("/staff-api/customers/" + encodeURIComponent(id), true);
  const c = detail.customer;
  const showOrders = can(member, "orders.view");
  const orders = showOrders && c.orderCount > 0 ? await fetchPageData<StaffOrderRow[]>("/staff-api/orders?stage=&query=" + c.reference, true) : [];
  const spent = Number(c.totalSpent ?? 0);
  const checkable = ["retry_pending", "no_match", "not_checked", "ineligible"].includes(c.status);
  return <>
    <PageHeader title={c.fullName || c.reference} back={{ href: "/staff/customers", label: "Customers" }} meta={`${c.reference} · joined ${day(c.joinedAt)}`}
      badge={<StatusBadge status={linkStatuses[c.status] ?? { label: c.status, tone: "neutral" }} />} />
    <dl className="ws-ov-stats ws-stock-stats">
      <div className="ws-ov-stat"><dt>Orders</dt><dd>{c.orderCount}</dd><small className="ws-muted">{detail.paidOrderCount} paid</small></div>
      <div className="ws-ov-stat"><dt>Total spent</dt><dd>{spent ? formatPrice(c.totalSpent!) : "—"}</dd>
        <small className="ws-muted">{detail.paidOrderCount ? "Average " + formatPrice((spent / detail.paidOrderCount).toFixed(2)) : "Paid orders only"}</small></div>
      <div className="ws-ov-stat"><dt>Last order</dt><dd>{c.lastOrderAt ? day(c.lastOrderAt) : "—"}</dd></div>
      <div className="ws-ov-stat"><dt>Returns · wishlist</dt><dd>{detail.returnCount} · {detail.wishlistCount}</dd><small className="ws-muted">returns requested · items saved</small></div>
    </dl>
    <DetailLayout
      main={<>
        <Card title="Profile">
          <DescriptionList items={[["Name", c.fullName || "—"], ["Customer number", c.reference], ["Mobile", <span key="m" className="ws-mono">{c.mobile}</span>, "Masked"],
            ["Email", detail.email || "—"], ["Joined", when(c.joinedAt)]]} />
        </Card>
        {showOrders && <Card title="Orders" count={c.orderCount} flush actions={c.orderCount > orders.length && <Link className="ws-link" href={"/staff/orders?query=" + c.reference}>All orders</Link>}>
          <DataTable caption="Orders" rows={orders} rowKey={(o) => o.number} params={{}} basePath={"/staff/customers/" + c.reference} paginate={false}
            empty={<p className="ws-muted" style={{ padding: 20, margin: 0 }}>No orders yet.</p>}
            columns={[
              { key: "n", header: "Order", primary: true, cell: (o) => <PrimaryCell href={"/staff/orders/" + o.number} title={o.number} sub={when(o.placedAt)} /> },
              { key: "items", header: "Items", align: "end", hide: "sm", cell: (o) => o.itemCount },
              { key: "total", header: "Total", align: "end", cell: (o) => formatPrice(o.amountPayable) },
              { key: "status", header: "Status", cell: (o) => <StatusBadge status={orderStatus(o)} /> },
            ]} />
        </Card>}
        <Card title="Saved addresses" count={detail.addresses.length}>
          {detail.addresses.length === 0 ? <p className="ws-muted" style={{ margin: 0 }}>No saved addresses.</p>
            : <ul className="ws-address-list">{detail.addresses.map((a, i) => <li key={i}>
              <p><strong>{a.fullName}</strong> <StatusBadge tone="neutral">{a.label === "work" ? "Work" : "Home"}</StatusBadge>{a.isDefault && <StatusBadge tone="accent">Default</StatusBadge>}</p>
              <p>{[a.line1, a.line2, a.landmark].filter(Boolean).join(", ")}</p>
              <p>{a.city}, {a.state} {a.pin}</p>
              <p className="ws-muted ws-mono">{a.mobile}</p>
            </li>)}</ul>}
        </Card>
      </>}
      side={<>
        <Card title="KuberanGold link">
          <DescriptionList single items={[
            ["Status", <StatusBadge key="s" status={linkStatuses[c.status] ?? { label: c.status, tone: "neutral" }} />, linkNotes[c.status]],
            (c.kuberangoldCustomerId || c.conflictingCustomerId) && ["KuberanGold ID", <span key="k" className="ws-mono">{c.kuberangoldCustomerId ?? c.conflictingCustomerId}</span>],
            c.checkedAt && ["Last checked", when(c.checkedAt), c.attempts ? `${c.attempts} attempt${c.attempts === 1 ? "" : "s"}` : undefined],
            c.status !== "conflict" && c.nextCheckAt && ["Next check", when(c.nextCheckAt)],
            c.lastError && ["Last error", c.lastError],
          ]} />
          {checkable && <CustomerLinkCheck reference={c.reference} />}
        </Card>
        <Card title="Account">
          <DescriptionList single items={[
            ["Sign-in", detail.locked ? <StatusBadge key="l" tone="warning">Locked</StatusBadge> : <StatusBadge key="l" tone="success">Can sign in</StatusBadge>,
              detail.locked && detail.lockedUntil ? `After too many wrong passwords. Unlocks ${when(detail.lockedUntil)}; OTP sign-in still works.` : undefined],
            ["Password", detail.passwordChangedAt ? "Set " + day(detail.passwordChangedAt) : "Not set; signs in with OTP"],
          ]} />
        </Card>
        <Note>Customer details are read-only here. Customers edit their own profile and addresses in My Palace.</Note>
      </>} />
  </>;
}
