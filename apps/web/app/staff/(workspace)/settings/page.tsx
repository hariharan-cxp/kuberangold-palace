import Link from "next/link";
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
        <Card title="Seller details for invoices">
          <DescriptionList items={[["Legal name", show("seller.legal_name")], ["Registered address", show("seller.address")], ["State", show("seller.state")],
            ["GSTIN", <span key="g" className="ws-mono">{show("seller.gstin")}</span>], ["PAN", show("seller.pan")]]} />
        </Card>
      </>}
      side={<Card title="History" count={events.length}>
        <Timeline items={events.map((e) => ({ title: settingLabels[e.key] ?? e.key, detail: `${e.previous || "—"} → ${e.value || "—"} · ${e.reason}`,
          meta: `${when(e.createdAt)} · ${e.staffEmail}` }))} />
      </Card>} />
  </>;
}
