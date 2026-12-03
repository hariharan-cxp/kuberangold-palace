import Link from "next/link";
import { Download } from "lucide-react";
import { Card } from "@/components/workspace/card";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice, formatWholeRupees } from "@/lib/format/currency";
import { indiaToday, param, type ListParams } from "@/lib/staff/list";
import { paymentMethodLabels } from "@/lib/staff/order-labels";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Sales report" };

type Share = { name: string; count: number; amount: string };
export type SalesReport = {
  from: string; to: string;
  totals: { orders: number; sales: string; averageOrder: string; cancelledOrders: number; cancelled: string; refunds: string; net: string;
    deliveryFees: string; tax: string; units: number };
  days: { day: string; orders: number; sales: string }[];
  categories: Share[]; methods: Share[]; products: Share[];
};

const presets: [string, string, () => [string, string]][] = [
  ["7d", "Last 7 days", () => [indiaToday(-6), indiaToday()]],
  ["30d", "Last 30 days", () => [indiaToday(-29), indiaToday()]],
  ["month", "This month", () => [indiaToday().slice(0, 8) + "01", indiaToday()]],
  ["lastmonth", "Last month", () => {
    const end = new Date(new Date(indiaToday().slice(0, 8) + "01T00:00:00Z").getTime() - 864e5).toISOString().slice(0, 10);
    return [end.slice(0, 8) + "01", end];
  }],
];
const date = /^\d{4}-\d{2}-\d{2}$/;
const label = (d: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { ...opts, timeZone: "UTC" });

/** A list of names with a bar showing each one's share of the amount, its count and amount. */
function Shares({ rows, total, countLabel, name = (n) => n }: { rows: Share[]; total: number; countLabel: string; name?: (n: string) => string }) {
  if (!rows.length) return <p className="ws-muted" style={{ margin: 0 }}>No sales in this period.</p>;
  return <table className="ws-share-table">
    <thead><tr><th>Name</th><th className="ws-num">{countLabel}</th><th className="ws-num">Sales</th><th className="ws-num">Share</th></tr></thead>
    <tbody>{rows.map((r) => { const share = total ? (Number(r.amount) / total) * 100 : 0;
      return <tr key={r.name}><th scope="row">{name(r.name)}<span className="ws-share-bar" aria-hidden><span style={{ width: share + "%" }} /></span></th>
        <td className="ws-num">{r.count}</td><td className="ws-num">{formatPrice(r.amount)}</td><td className="ws-num">{share.toFixed(0)}%</td></tr>; })}</tbody>
  </table>;
}

/**
 * Sales for a period: totals, a bar per day, and sales by category, payment method and product. A sale is a paid order placed
 * in the period (including ones later cancelled, shown separately); refunds count when paid out in the period.
 */
export default async function SalesReportPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  await requireStaffPage("orders.view");
  const params = await searchParams;
  const preset = presets.find(([key]) => key === param(params, "period")) ?? (date.test(param(params, "from")) ? undefined : presets[1]);
  let [from, to] = preset ? preset[2]() : [param(params, "from"), date.test(param(params, "to")) ? param(params, "to") : indiaToday()];
  if (to < from) [from, to] = [to, from];
  const report = await fetchPageData<SalesReport>(`/staff-api/reports/sales?from=${from}&to=${to}`, true);
  const t = report.totals, sales = Number(t.sales);
  const peak = Math.max(1, ...report.days.map((d) => Number(d.sales)));
  const best = report.days.reduce<SalesReport["days"][number] | null>((b, d) => (Number(d.sales) > Number(b?.sales ?? 0) ? d : b), null);
  const ordersHref = `/staff/orders?from=${from}&to=${to}`;
  return <>
    <PageHeader title="Sales report" meta={`${label(from, { day: "numeric", month: "short", year: "numeric" })} – ${label(to, { day: "numeric", month: "short", year: "numeric" })} · paid orders placed in the period`}
      actions={<a className="ws-btn" href={`/staff/sales-report/export?from=${from}&to=${to}`}><Download aria-hidden />Export CSV</a>} />
    <div className="ws-report-period">
      <nav className="ws-segmented" aria-label="Period">{presets.map(([key, name]) => <Link key={key} href={"/staff/sales-report?period=" + key}
        aria-current={preset?.[0] === key ? "page" : undefined}>{name}</Link>)}</nav>
      <form action="/staff/sales-report" method="get" className="ws-report-dates">
        <label>From<input type="date" name="from" defaultValue={from} max={indiaToday()} required /></label>
        <label>To<input type="date" name="to" defaultValue={to} max={indiaToday()} required /></label>
        <button className="ws-btn ws-btn--small">Show</button>
      </form>
    </div>
    <dl className="ws-ov-stats ws-stock-stats">
      <div className="ws-ov-stat"><dt>Sales</dt><dd>{formatWholeRupees(sales)}</dd><small className="ws-muted"><Link className="ws-link" href={ordersHref}>{t.orders} paid order{t.orders === 1 ? "" : "s"}</Link> · {t.units} item{t.units === 1 ? "" : "s"}</small></div>
      <div className="ws-ov-stat"><dt>Average order</dt><dd>{formatWholeRupees(Number(t.averageOrder))}</dd><small className="ws-muted">Includes delivery {formatWholeRupees(Number(t.deliveryFees))}</small></div>
      <div className="ws-ov-stat"><dt>Refunds paid out</dt><dd>{formatWholeRupees(Number(t.refunds))}</dd><small className="ws-muted">{t.cancelledOrders} cancelled order{t.cancelledOrders === 1 ? "" : "s"} ({formatWholeRupees(Number(t.cancelled))})</small></div>
      <div className="ws-ov-stat"><dt>Net sales</dt><dd>{formatWholeRupees(Number(t.net))}</dd><small className="ws-muted">Sales minus refunds · GST included {formatWholeRupees(Number(t.tax))}</small></div>
    </dl>
    <Card title="Sales by day" description={best ? `Best day: ${label(best.day)} with ${formatPrice(best.sales)}` : undefined}>
      {report.days.length > 92 ? <p className="ws-muted" style={{ margin: 0 }}>Choose up to three months to see each day.</p>
        : <div className="ws-day-chart" role="img" aria-label={`Sales by day from ${label(from)} to ${label(to)}`}>
          <div className="ws-day-bars" style={{ gridTemplateColumns: `repeat(${report.days.length}, minmax(0, 1fr))` }}>
            {report.days.map((d) => <div key={d.day} className="ws-day" tabIndex={0}>
              <span className="ws-day-bar" style={{ height: `${(Number(d.sales) / peak) * 100}%` }} />
              <span className="ws-day-tip" role="tooltip"><strong>{label(d.day, { weekday: "short", day: "numeric", month: "short" })}</strong>{formatPrice(d.sales)} · {d.orders} order{d.orders === 1 ? "" : "s"}</span>
            </div>)}
          </div>
          <div className="ws-day-axis"><span>{label(report.days[0]?.day ?? from)}</span><span>{formatWholeRupees(peak)} peak</span><span>{label(report.days.at(-1)?.day ?? to)}</span></div>
        </div>}
    </Card>
    <div className="ws-report-grid">
      <Card title="By category"><Shares rows={report.categories} total={report.categories.reduce((s, r) => s + Number(r.amount), 0)} countLabel="Items" /></Card>
      <Card title="By payment method"><Shares rows={report.methods} total={report.methods.reduce((s, r) => s + Number(r.amount), 0)} countLabel="Payments"
        name={(m) => paymentMethodLabels[m] ?? m} /></Card>
    </div>
    <Card title="Top products" description="By sales, up to 10."><Shares rows={report.products} total={report.categories.reduce((s, r) => s + Number(r.amount), 0)} countLabel="Items" /></Card>
  </>;
}
