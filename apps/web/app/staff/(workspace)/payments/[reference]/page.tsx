import Link from "next/link";
import { ManualPaymentDecision } from "@/components/staff/manual-payment-decision";
import { Card, DescriptionList, DetailLayout, Note } from "@/components/workspace/card";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import type { ManualPaymentReview } from "@/lib/staff/payment-review-types";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { paymentDecision } from "@/lib/staff/status";
import { day, when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Payment" };
const decided: Record<string, string> = { approved: "Payment approved. The order is now Payment confirmed.", rejected: "Payment rejected. The order's items were released." };

/** One Manual payment: what the customer says they paid, against the order total, and the decision. */
export default async function PaymentPage({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<{ decided?: string }> }) {
  const member = await requireStaffPage("payments.approve");
  const [{ reference }, view] = await Promise.all([params, searchParams]);
  const p = await fetchPageData<ManualPaymentReview>("/staff-api/payments/" + encodeURIComponent(reference), true);
  const mismatch = p.amountEntered !== p.orderAmount;
  return <>
    <Flash message={decided[view.decided ?? ""]} clear={["decided"]} />
    <PageHeader title={p.paymentReference} back={{ href: "/staff/payments", label: "Payments" }}
      badge={<span className="ws-badges"><StatusBadge status={paymentDecision(p.decision)} />{p.overdue && !p.decision && <StatusBadge tone="critical">Waiting over 48 hours</StatusBadge>}</span>}
      meta={`Manual payment for order ${p.orderNumber} · submitted ${when(p.submittedAt)}`} />
    <DetailLayout
      main={<>
        {!p.decision && <Card title="Verify against the bank statement" next>
          {mismatch && <div className="ws-alert" data-tone="warning" style={{ marginBottom: 16 }}><p>The customer entered {formatPrice(p.amountEntered)}, but the order total is {formatPrice(p.orderAmount)}.</p></div>}
          <ManualPaymentDecision key={p.paymentReference} review={p} />
        </Card>}
        {p.decision && <Card title="Decision">
          <DescriptionList items={[
            ["Decision", <StatusBadge key="d" status={paymentDecision(p.decision)} />], ["By", p.decidedBy ?? "—", p.decidedAt ? when(p.decidedAt) : undefined],
            p.amountReceived && ["Amount received", formatPrice(p.amountReceived)], ["Note or reason", p.decisionReason ?? "—"],
          ]} />
        </Card>}
        <Card title="What the customer entered">
          <DescriptionList items={[
            ["UTR", <span key="u" className="ws-mono">{p.utr}</span>], ["Amount", <span key="a" className={mismatch ? "ws-negative" : undefined}>{formatPrice(p.amountEntered)}</span>],
            ["Paid on", day(p.paidOn)], ["Paid from", p.paidFrom ?? "—"],
          ]} />
        </Card>
      </>}
      side={<>
        <Card title="Order">
          <DescriptionList single items={[
            ["Order", can(member, "orders.view") ? <Link key="o" className="ws-link" href={"/staff/orders/" + p.orderNumber}>{p.orderNumber}</Link> : p.orderNumber],
            ["Order total", <strong key="t">{formatPrice(p.orderAmount)}</strong>],
            ["Customer", p.customerName ?? "—", `${p.customerReference} · ${p.customerMobile}`],
          ]} />
        </Card>
        <Note>Approve only when a credit with this UTR and the full order total appears on the bank statement.</Note>
      </>} />
  </>;
}
