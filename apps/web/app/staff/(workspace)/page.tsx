import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { Boxes, ChevronRight, CreditCard, Plus, ShoppingBag, Undo2, Users } from "lucide-react";
import { Card } from "@/components/workspace/card";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import type { ListParams } from "@/lib/staff/list";
import { shortcutActions } from "@/lib/staff/navigation";
import { orderEventLabels } from "@/lib/staff/order-labels";
import type { OverviewActivity, OverviewSection, StaffOverview } from "@/lib/staff/overview-types";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { orderStatus, stockStatus } from "@/lib/staff/status";
import { day, movementLabels, when } from "@/lib/stock/stock-labels";
import type { StockMovementKind } from "@/lib/stock/types";
import { palaceNow } from "@/lib/api/palace-clock";

export const metadata = { title: "Overview" };

const zone = "Asia/Kolkata";
const everySection: OverviewSection[] = ["orders", "today", "payments", "returns", "refunds", "stock", "receipts", "catalog", "activity", "customers"];
type Tone = "stage" | "critical" | "warning" | "neutral";
type AreaRow = { label: string; href: string; count: number | null; tone: Tone; oldest?: string | null; note?: string };
type Area = { key: string; title: string; icon: LucideIcon; rows: AreaRow[] };

function greeting() {
  const hour = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: zone }));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

/** How long ago, in the largest whole unit: "25 min", "3 h", "2 days". now is the database's clock (palaceNow). */
function waited(iso: string, now: number) {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"}`;
}
/** Time only for today (India time), otherwise date and time. */
function time(iso: string) {
  const at = new Date(iso), key = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: zone });
  return key(at) === key(new Date()) ? at.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: zone }) : when(iso);
}

/**
 * The staff home, in the order staff use it: today's numbers, work to do by area, recent orders and low stock, then recent
 * activity and stock receipts. A role always gets the same cards in the same places; only numbers change. Charts and
 * comparisons belong in Analytics. Every number comes from GET /staff-api/overview, which returns only what the role can
 * open, counted with the same filters as the lists the numbers link to. See docs/staff-overview-plan.md.
 */
export default async function StaffOverviewPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const member = await requireStaffPage();
  const [params, now] = await Promise.all([searchParams, palaceNow()]);
  let data: StaffOverview | null = null;
  try {
    data = await fetchPageData<StaffOverview>("/staff-api/overview", true);
  } catch (error) {
    unstable_rethrow(error); // Sign-in and password redirects must still happen.
    data = null; // Every section the role can see shows as unavailable.
  }
  const unavailable = new Set<OverviewSection>(data ? data.unavailable : everySection);
  // The API leaves out what the role can't open; the same permissions decide the layout, so it never depends on the data.
  const stockView = ["stock.adjust", "stock.receive", "catalog.manage"].some((p) => can(member, p));
  const allowed: Record<OverviewSection, boolean> = {
    orders: can(member, "orders.view"), today: can(member, "orders.view"), payments: can(member, "payments.approve"),
    returns: can(member, "orders.view"), refunds: can(member, "orders.view"), catalog: can(member, "catalog.manage"), stock: stockView,
    receipts: ["stock.receive", "vendors.manage"].some((p) => can(member, p)), activity: can(member, "orders.view") || stockView,
    customers: can(member, "customers.view"),
  };
  const shows = (section: OverviewSection) => allowed[section];
  const missing = (section: OverviewSection) => unavailable.has(section);
  const { orders, today, payments, returns, refunds, stock, receipts, activity, customers } = data ?? {};
  const inProducts = (n?: number) => n == null || n === 0 ? undefined : `in ${n} product${n === 1 ? "" : "s"}`;

  const row = (section: OverviewSection, label: string, href: string, count: number | null | undefined, tone: Tone, oldest?: string | null, note?: string): AreaRow | false =>
    shows(section) && { label, href, count: missing(section) ? null : count ?? null, tone, oldest, note };
  const areas: Area[] = ([
    { key: "orders", title: "Orders", icon: ShoppingBag, rows: [
      row("orders", "Ready to release", "/staff/orders?tab=ready", orders?.ready, "stage", orders?.oldest.ready, can(member, "orders.release") ? undefined : "View only"),
      row("orders", "Ready to pack", "/staff/orders?tab=pack", orders?.pack, "stage", orders?.oldest.pack, can(member, "orders.fulfil") ? undefined : "View only"),
      row("orders", "Ready to dispatch", "/staff/orders?tab=dispatch", orders?.dispatch, "stage", orders?.oldest.dispatch, can(member, "orders.fulfil") ? undefined : "View only"),
      row("orders", "Delivery problems", "/staff/orders?tab=problems", orders?.problems, "critical", orders?.oldest.problems),
    ] },
    { key: "money", title: "Payments & refunds", icon: CreditCard, rows: [
      row("payments", "Payments to verify", "/staff/payments", payments?.awaiting, "warning", payments?.oldest),
      row("refunds", "Refunds failed", "/staff/refunds?tab=failed", refunds?.failed, "critical", refunds?.failedOldest),
      row("refunds", "Refunds needed", "/staff/refunds?tab=needed", refunds?.needed, "warning", refunds?.neededOldest),
    ] },
    { key: "returns", title: "Returns", icon: Undo2, rows: [
      row("returns", "Return requests", "/staff/returns", returns?.requested, "warning", returns?.requestedOldest),
      row("returns", "Returns to inspect", "/staff/returns?tab=picked_up", returns?.pickedUp, "warning", returns?.pickedUpOldest),
    ] },
    { key: "inventory", title: "Inventory", icon: Boxes, rows: [
      // Sizes, as on the Stock page's summary numbers; the linked list shows the products they belong to.
      row("stock", "Sizes out of stock", "/staff/stock?level=out&listing=published", stock?.out, "critical", undefined, inProducts(stock?.outProducts)),
      row("stock", "Sizes running low", "/staff/stock?level=low&listing=published", stock?.low, "warning", undefined, inProducts(stock?.lowProducts)),
      row("catalog", "Draft products", "/staff/products?status=draft", data?.draftProducts, "neutral"),
    ] },
    { key: "customers", title: "Customers", icon: Users, rows: [
      row("customers", "KuberanGold link conflicts", "/staff/customers?status=conflict", customers?.conflicts, "critical", customers?.conflictsOldest),
    ] },
  ]).map((area) => ({ ...area, rows: area.rows.filter((r): r is AreaRow => !!r) })).filter((area) => area.rows.length > 0);
  const open = areas.flatMap((a) => a.rows).filter((r) => r.tone !== "stage" && (r.count ?? 0) > 0).length;

  const actions = shortcutActions.filter((a) => can(member, a.permission)).slice(0, 2);
  const first = (member.fullName ?? member.email).split(/[\s@]/)[0];
  const unavailableNote = (what: string) => <p className="ws-ov-missing">{what} couldn&apos;t be loaded. Refresh to try again.</p>;

  return <div className="ws-ov">
    <Flash message={params.denied ? "Your role doesn't include that page. Ask an Admin if you need access." : params.password ? "Your password has been changed." : null}
      tone={params.denied ? "critical" : "success"} clear={["denied", "password"]} />
    <PageHeader title={`${greeting()}, ${first}`}
      meta={`${member.roleName} · ${new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: zone })}`}
      actions={actions.length > 0 && <>{actions.map((a, i) =>
        <Link key={a.href} className={"ws-btn" + (i === 0 ? " ws-btn--primary" : "")} href={a.href}><Plus aria-hidden />{a.label}</Link>)}</>} />

    {/* A. Today: four plain numbers since midnight India time. No comparisons; those belong in Analytics. */}
    {shows("today") && <section aria-labelledby="ov-today">
      <h2 className="ws-ov-section-title" id="ov-today">Today <span>since midnight IST</span>
        <Link className="ws-link ws-ov-title-link" href="/staff/sales-report">Sales report<ChevronRight aria-hidden /></Link></h2>
      {missing("today") || !today ? unavailableNote("Today's numbers") : <dl className="ws-ov-stats">
        <div className="ws-ov-stat"><dt>Orders placed</dt><dd>{today.ordersPlaced}</dd></div>
        <div className="ws-ov-stat"><dt>Payments confirmed</dt><dd>{today.paymentsConfirmed}</dd></div>
        <div className="ws-ov-stat"><dt>Amount confirmed</dt><dd>{formatPrice(today.amountConfirmed)}</dd></div>
        <div className="ws-ov-stat"><dt>Orders delivered</dt><dd>{today.ordersDelivered}</dd></div>
      </dl>}
    </section>}

    {/* B. To do: one card per area; every row links to the list it counts. */}
    {areas.length > 0 && <section aria-labelledby="ov-todo">
      <h2 className="ws-ov-section-title" id="ov-todo">To do
        <span data-tone={open === 0 ? "clear" : "open"}>{open === 0 ? "all clear" : `${open} ${open === 1 ? "queue needs" : "queues need"} attention`}</span></h2>
      <div className="ws-ov-areas" style={{ "--ov-areas": areas.length } as React.CSSProperties}>{areas.map((area) => {
        const waiting = area.rows.filter((r) => r.tone !== "stage" && (r.count ?? 0) > 0).length;
        return <section key={area.key} className="ws-card ws-ov-area" aria-labelledby={"ov-" + area.key}>
          <div className="ws-ov-head">
            <h3 id={"ov-" + area.key}><span className="ws-ov-area-icon"><area.icon aria-hidden /></span>{area.title}</h3>
            <span className="ws-ov-area-state" data-clear={waiting === 0 || undefined}>{waiting === 0 ? "Clear" : `${waiting} open`}</span>
          </div>
          <ul className="ws-ov-rows">{area.rows.map((r) => {
            const hint = r.count === null ? "Couldn't load" : [r.count > 0 && r.oldest ? "Oldest " + waited(r.oldest, now) : "", r.note ?? ""].filter(Boolean).join(" · ");
            return <li key={r.label}>
              <Link href={r.href} data-tone={r.count === null ? "missing" : r.count > 0 ? r.tone : "zero"}>
                <span className="ws-ov-row-label">{r.label}{hint && <small>{hint}</small>}</span>
                <span className="ws-ov-row-count">{r.count ?? "—"}</span>
                <ChevronRight aria-hidden />
              </Link>
            </li>;
          })}</ul>
        </section>;
      })}</div>
    </section>}

    {/* C. Recent orders and low stock, two equal columns. */}
    {(shows("orders") || shows("stock")) && <div className="ws-ov-pair">
      {shows("orders") && <Card className="ws-ov-card" title="Recent orders" flush actions={<Link className="ws-link" href="/staff/orders">View all</Link>}>
        {missing("orders") || !orders ? unavailableNote("Recent orders")
          : orders.recent.length === 0 ? <p className="ws-ov-empty">No orders yet. They appear here as soon as customers place them.</p>
          : <ul className="ws-ov-list">{orders.recent.map((o) => <li key={o.number}>
            <Link href={"/staff/orders/" + o.number}>
              <span className="ws-ov-list-main"><strong>{o.number}</strong><small>{[o.customerName, time(o.placedAt)].filter(Boolean).join(" · ")}</small></span>
              <span className="ws-ov-units">{formatPrice(o.amountPayable)}</span>
              <span className="ws-ov-badge"><StatusBadge status={orderStatus(o)} /></span>
            </Link>
          </li>)}</ul>}
      </Card>}
      {shows("stock") && <Card className="ws-ov-card" title="Low stock" flush actions={<Link className="ws-link" href="/staff/stock?level=low&listing=published">View all</Link>}>
        {missing("stock") || !stock ? unavailableNote("Stock")
          : stock.lowSkus.length === 0 ? <p className="ws-ov-empty">No published SKU is down to its low-stock level.</p>
          : <ul className="ws-ov-list">{stock.lowSkus.map((s) => <li key={s.sku}>
            <Link href={"/staff/stock/" + encodeURIComponent(s.sku)}>
              <span className="ws-ov-list-main"><strong>{s.productName}</strong>
                <small>{[s.sku, s.size && "Size " + s.size, s.purity, s.weight && s.weight + " g"].filter(Boolean).join(" · ")}</small></span>
              <span className="ws-ov-units">{s.stock} {s.stock === 1 ? "unit" : "units"}</span>
              <span className="ws-ov-badge"><StatusBadge status={stockStatus(s.stock, s.lowStockAt)} /></span>
            </Link>
          </li>)}</ul>}
      </Card>}
    </div>}

    {/* D. Recent activity and stock receipts, two equal columns. */}
    {(shows("activity") || shows("receipts")) && <div className="ws-ov-pair">
      {shows("activity") && <Card className="ws-ov-card" title="Recent activity" flush
        actions={<span className="ws-ov-note">{shows("orders") ? "Latest order updates" : "Latest stock changes"}</span>}>
        {missing("activity") || !activity ? unavailableNote("Recent activity")
          : activity.length === 0 ? <p className="ws-ov-empty">Nothing has happened yet.</p>
          : <ol className="ws-ov-list ws-ov-feed">{activity.map((a, i) => <li key={i}><ActivityLine item={a} /></li>)}</ol>}
      </Card>}
      {shows("receipts") && <Card className="ws-ov-card" title="Recent stock receipts" flush actions={<Link className="ws-link" href="/staff/stock-receipts">View all</Link>}>
        {missing("receipts") || !receipts ? unavailableNote("Stock receipts")
          : receipts.length === 0 ? <p className="ws-ov-empty">No stock received yet.</p>
          : <ul className="ws-ov-list">{receipts.map((r) => <li key={r.reference}>
            <Link href={"/staff/stock-receipts/" + encodeURIComponent(r.reference)}>
              <span className="ws-ov-list-main"><strong>{r.reference}</strong><small>{r.vendorName} · received {day(r.receivedOn)}</small></span>
              <span className="ws-ov-units">{r.units} {r.units === 1 ? "unit" : "units"}</span>
            </Link>
          </li>)}</ul>}
      </Card>}
    </div>}
  </div>;
}

/** One activity line: time, what happened, the order or SKU, and who did it. Links to the record. */
function ActivityLine({ item }: { item: OverviewActivity }) {
  const order = item.kind === "order";
  const what = order ? orderEventLabels[item.type] ?? item.type : movementLabels[item.type as StockMovementKind] ?? item.type;
  return <Link href={order ? "/staff/orders/" + item.reference : "/staff/stock/" + encodeURIComponent(item.reference)}>
    <span className="ws-ov-feed-time">{time(item.at)}</span>
    <span className="ws-ov-list-main">
      <strong>{what}{!order && item.change != null && <span className="ws-ov-change">{" " + (item.change > 0 ? "+" + item.change : item.change)}</span>}</strong>
      <small>{(order ? item.reference : [item.name, item.reference].filter(Boolean).join(" · ")) + " · " + item.actor}</small>
    </span>
    <ChevronRight aria-hidden />
  </Link>;
}
