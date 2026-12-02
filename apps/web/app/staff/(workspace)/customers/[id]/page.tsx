import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, DescriptionList, DetailLayout, Note } from "@/components/workspace/card";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import type { StaffCustomerRow } from "@/lib/staff/customer-types";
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

/** One customer, read-only: profile, KuberanGold link and their orders. */
export default async function StaffCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const member = await requireStaffPage("customers.view");
  const { id } = await params;
  const all = await fetchPageData<StaffCustomerRow[]>("/staff-api/customers?status=", true);
  const c = all.find((row) => row.reference === id || row.customerId === id);
  if (!c) notFound();
  const showOrders = can(member, "orders.view");
  const orders = showOrders && c.orderCount > 0 ? await fetchPageData<StaffOrderRow[]>("/staff-api/orders?stage=&query=" + c.reference, true) : [];
  return <>
    <PageHeader title={c.fullName || c.reference} back={{ href: "/staff/customers", label: "Customers" }} meta={`${c.reference} · joined ${day(c.joinedAt)}`}
      badge={<StatusBadge status={linkStatuses[c.status] ?? { label: c.status, tone: "neutral" }} />} />
    <DetailLayout
      main={<>
        <Card title="Profile">
          <DescriptionList items={[["Name", c.fullName || "—"], ["Customer number", c.reference], ["Mobile", <span key="m" className="ws-mono">{c.mobile}</span>, "Masked"],
            ["Joined", when(c.joinedAt)]]} />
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
        </Card>
        <Note>Customer details are read-only here. Customers edit their own profile in My Palace.</Note>
      </>} />
  </>;
}
