import Link from "next/link";
import { RefundActions } from "@/components/staff/refund-actions";
import { Card, DescriptionList, DetailLayout, Note, Timeline } from "@/components/workspace/card";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import type { Refund } from "@/lib/order/types";
import { indiaToday } from "@/lib/staff/list";
import { paymentMethodLabels, refundDestinationLabels, refundSourceLabels } from "@/lib/staff/order-labels";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { refundStatus } from "@/lib/staff/status";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Refund" };
type RefundEvent = { type: string; detail: string; actor: string; createdAt: string };
const doneMessages: Record<string, string> = { retried: "Refund retried.", recorded: "Bank transfer recorded." };
const eventLabels: Record<string, string> = { created: "Created", succeeded: "Refunded", failed: "Failed", retried: "Retried", bank_transfer_recorded: "Bank transfer recorded" };

/** One refund: where it goes, its state and every attempt; a failed one can be retried and a bank transfer recorded. */
export default async function RefundPage({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<{ done?: string }> }) {
  const member = await requireStaffPage("orders.view");
  const [{ reference }, view] = await Promise.all([params, searchParams]);
  const { refund: r, events } = await fetchPageData<{ refund: Refund; events: RefundEvent[] }>("/staff-api/refunds/" + encodeURIComponent(reference), true);
  const actionable = (r.status === "failed" && r.destination !== "bank_transfer") || (r.status === "pending" && r.destination === "bank_transfer");
  return <>
    <Flash message={doneMessages[view.done ?? ""]} clear={["done"]} />
    <PageHeader title={r.reference} back={{ href: "/staff/refunds", label: "Refunds" }} badge={<StatusBadge status={refundStatus(r)} />}
      meta={`${formatPrice(r.amount)} for order ${r.orderNumber} · ${refundSourceLabels[r.source]}`} />
    <DetailLayout
      main={<>
        {actionable && <Card title={r.status === "failed" ? "Retry the refund" : "Record the bank transfer"} next>
          {can(member, "refunds.issue") ? <RefundActions refund={r} today={indiaToday()} /> : <Note>Waiting for someone with Refunds permission.</Note>}
        </Card>}
        <Card title="Details">
          <DescriptionList items={[
            ["Amount", <strong key="a">{formatPrice(r.amount)}</strong>], ["For", refundSourceLabels[r.source], r.reason],
            ["To", refundDestinationLabels[r.destination], r.instrument], ["Original payment", r.paymentReference, paymentMethodLabels[r.paymentMethod] ?? r.paymentMethod],
            ["Attempts", r.attempts], r.providerReference && ["Provider reference", <span key="p" className="ws-mono">{r.providerReference}</span>],
            r.failureReason && r.status === "failed" && ["Last failure", r.failureReason], r.settledAt && ["Settled", when(r.settledAt)],
          ]} />
        </Card>
      </>}
      side={<>
        <Card title="Links">
          <DescriptionList single items={[
            ["Order", <Link key="o" className="ws-link" href={"/staff/orders/" + r.orderNumber}>{r.orderNumber}</Link>],
            r.returnReference && ["Return", <Link key="r" className="ws-link" href={"/staff/returns/" + r.returnReference}>{r.returnReference}</Link>],
          ]} />
        </Card>
        <Card title="Activity">
          <Timeline items={events.slice().reverse().map((e) => ({ title: eventLabels[e.type] ?? e.type, detail: e.detail || undefined, meta: `${when(e.createdAt)} · ${e.actor}` }))} />
        </Card>
      </>} />
  </>;
}
