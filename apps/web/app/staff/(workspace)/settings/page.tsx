import Link from "next/link";
import { formatPrice } from "@/lib/format/currency";
import { Pencil } from "lucide-react";
import { Card, DescriptionList, DetailLayout, Timeline } from "@/components/workspace/card";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import type { PalaceSetting, PalaceSettingEvent } from "@/lib/staff/payment-review-types";
import { settingLabels } from "@/lib/staff/setting-labels";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Settings" };
/** History shows only the last 4 digits of the bank account number, so the full number appears in one place only. */
const shown = (key: string, value: string) => !value ? "—" : key === "manual_payment.account_number" && value.length > 4 ? "••••" + value.slice(-4) : value;

/** Store settings, read-only, with Edit for Admin. Every change is recorded with its reason. */
export default async function StaffSettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireStaffPage("settings.manage");
  const view = await searchParams;
  const { settings, events } = await fetchPageData<{ settings: PalaceSetting[]; events: PalaceSettingEvent[] }>("/staff-api/settings", true);
  const v = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const show = (key: string) => v[key] || <span className="ws-muted">Not set</span>;
  const enabled = v["manual_payment.enabled"] === "true";
  return <>
    <Flash message={view.saved ? "Settings saved." : null} clear={["saved"]} />
    <PageHeader title="Settings" meta="Only Admin can change settings. Every change is recorded."
      actions={<Link className="ws-btn ws-btn--primary" href="/staff/settings/edit"><Pencil aria-hidden />Edit settings</Link>} />
    <DetailLayout
      main={<>
        <Card title="Manual payment" actions={enabled ? <StatusBadge tone="success">Offered at checkout</StatusBadge> : <StatusBadge tone="neutral">Off</StatusBadge>}>
          <DescriptionList items={[["Account name", show("manual_payment.account_name")], ["Account number", <span key="a" className="ws-mono">{show("manual_payment.account_number")}</span>],
            ["IFSC", <span key="i" className="ws-mono">{show("manual_payment.ifsc")}</span>], ["UPI ID", show("manual_payment.upi_id")],
            ["Bank", show("manual_payment.bank_name")], ["Branch", show("manual_payment.branch")]]} />
        </Card>
        {enabled && <Card title="What customers see" description="On the payment page, when they choose Manual payment. Each line has a Copy button.">
          <p className="ws-muted" style={{ marginTop: 0 }}>Pay by bank transfer (NEFT, RTGS or IMPS) or UPI, then enter the transaction reference below.</p>
          <DescriptionList single items={[["Account name", v["manual_payment.account_name"]], ["Account number", <span key="a" className="ws-mono">{v["manual_payment.account_number"]}</span>],
            ["IFSC", <span key="i" className="ws-mono">{v["manual_payment.ifsc"]}</span>],
            ["Bank", v["manual_payment.bank_name"] + (v["manual_payment.branch"] ? ", " + v["manual_payment.branch"] : "")], ["UPI ID", v["manual_payment.upi_id"]]]} />
          <p className="ws-muted" style={{ marginBottom: 0 }}>Then: &ldquo;Pay exactly ₹…&rdquo; with the order total, and fields for the UTR, payment date and amount paid.</p>
        </Card>}
        <Card title="Delivery" actions={v["delivery.free_above"] ? <StatusBadge tone="success">Free delivery on</StatusBadge> : <StatusBadge tone="neutral">Off</StatusBadge>}>
          <DescriptionList items={[["Free delivery on orders of", v["delivery.free_above"] ? formatPrice(v["delivery.free_above"]) + " or more" : <span key="f" className="ws-muted">Off: each PIN code&apos;s own fee applies</span>]]} />
        </Card>
        <Card title="Customer contact" description="Shown in the storefront footer.">
          <DescriptionList items={[["Support phone", show("store.support_phone")], ["WhatsApp", show("store.whatsapp")], ["Support email", show("store.support_email")],
            ["Support hours", show("store.hours")]]} />
        </Card>
        <Card title="Seller details for invoices">
          <DescriptionList items={[["Legal name", show("seller.legal_name")], ["Registered address", show("seller.address")], ["State", show("seller.state")],
            ["GSTIN", <span key="g" className="ws-mono">{show("seller.gstin")}</span>], ["PAN", show("seller.pan")]]} />
        </Card>
      </>}
      side={<Card title="History" count={events.length}>
        <Timeline items={events.map((e) => ({ title: settingLabels[e.key] ?? e.key, detail: `${shown(e.key, e.previous)} → ${shown(e.key, e.value)} · ${e.reason}`,
          meta: `${when(e.createdAt)} · ${e.staffEmail}` }))} />
      </Card>} />
  </>;
}
