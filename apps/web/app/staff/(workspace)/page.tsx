import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Boxes, CircleAlert, ClipboardCheck, CreditCard, FilePen, IndianRupee, PackageOpen, PackageSearch, Plus, RotateCcw, Truck, Undo2 } from "lucide-react";
import { Card } from "@/components/workspace/card";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import type { ListParams } from "@/lib/staff/list";
import { shortcutActions } from "@/lib/staff/navigation";
import type { OverviewSection, StaffOverview } from "@/lib/staff/overview-types";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { orderStatus, stockStatus } from "@/lib/staff/status";
import { day, when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Overview" };

const zone = "Asia/Kolkata";
const everySection: OverviewSection[] = ["orders", "today", "payments", "returns", "refunds", "stock", "receipts", "catalog"];
type Attention = { section: OverviewSection; label: string; hint: string; href: string; count: number | null; icon: LucideIcon; tone: "critical" | "warning" | "neutral" };

function greeting() {
  const hour = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: zone }));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

/**
 * The staff home: what needs attention, where orders are in the pipeline, today's numbers and recent work. Analysis (trends,
 * comparisons, sales breakdowns) belongs in a separate Analytics module. Every number comes from GET /staff-api/overview, which
 * returns only the sections this member's role can open, using the same filters as the pages they link to.
 */
export default async function StaffOverviewPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const member = await requireStaffPage();
  const params = await searchParams;
  let data: StaffOverview | null = null;
  try {
    data = await fetchPageData<StaffOverview>("/staff-api/overview", true);
  } catch {
    data = null; // Shown below as unavailable sections; sign-in and password redirects still happen inside fetchPageData.
  }
  const unavailable = new Set<OverviewSection>(data ? data.unavailable : everySection);
  // The API already leaves out what the role can't open; the same permissions decide the layout, and a section that failed
  // (or the whole request failing) shows as unavailable instead of as zero.
  const allowed: Record<OverviewSection, boolean> = {
    orders: can(member, "orders.view"), today: can(member, "orders.view"), payments: can(member, "payments.approve"),
    returns: can(member, "orders.view"), refunds: can(member, "orders.view"), catalog: can(member, "catalog.manage"),
    stock: ["stock.adjust", "stock.receive", "catalog.manage"].some((p) => can(member, p)),
    receipts: ["stock.receive", "vendors.manage"].some((p) => can(member, p)),
  };
  const shows = (section: OverviewSection) => allowed[section];
  const missing = (section: OverviewSection) => unavailable.has(section);
  const { orders, today, returns, refunds, stock, receipts } = data ?? {};

  // Exceptions first, then routine work waiting on someone. Order stages are in the pipeline, not here.
  const attention: Attention[] = ([
    shows("orders") && { section: "orders", label: "Delivery problems", hint: "Failed or late deliveries", href: "/staff/orders?tab=problems",
      count: orders?.problems ?? null, icon: CircleAlert, tone: "critical" },
    shows("refunds") && { section: "refunds", label: "Refunds failed", hint: "Retry or refund by bank transfer", href: "/staff/refunds?tab=failed",
      count: refunds?.failed ?? null, icon: RotateCcw, tone: "critical" },
    shows("payments") && { section: "payments", label: "Payments to verify", hint: "Manual payments awaiting verification", href: "/staff/payments",
      count: data?.paymentsToVerify ?? null, icon: CreditCard, tone: "warning" },
    shows("refunds") && { section: "refunds", label: "Refunds needed", hint: "Late payments to send back", href: "/staff/refunds?tab=needed",
      count: refunds?.needed ?? null, icon: IndianRupee, tone: "warning" },
    shows("returns") && { section: "returns", label: "Return requests", hint: "Awaiting approval or rejection", href: "/staff/returns",
      count: returns?.requested ?? null, icon: Undo2, tone: "warning" },
    shows("returns") && { section: "returns", label: "Returns to inspect", hint: "Picked up, awaiting inspection", href: "/staff/returns?tab=picked_up",
      count: returns?.pickedUp ?? null, icon: PackageSearch, tone: "warning" },
    shows("stock") && { section: "stock", label: "SKUs out of stock", hint: "Published SKUs with 0 units", href: "/staff/stock?level=out&listing=published",
      count: stock?.out ?? null, icon: Boxes, tone: "critical" },
    shows("catalog") && { section: "catalog", label: "Draft products", hint: "Not on the storefront yet", href: "/staff/products?status=draft",
      count: data?.draftProducts ?? null, icon: FilePen, tone: "neutral" },
  ] as (Attention | false)[]).filter((a): a is Attention => !!a);
  const open = attention.filter((a) => a.count !== 0);
  const clear = attention.filter((a) => a.count === 0);

  const stages = [
    { label: "Ready to release", hint: "Paid, not yet released", href: "/staff/orders?tab=ready", count: orders?.ready, icon: ClipboardCheck, acts: can(member, "orders.release") },
    { label: "Ready to pack", hint: "Released, not yet packed", href: "/staff/orders?tab=pack", count: orders?.pack, icon: PackageOpen, acts: can(member, "orders.fulfil") },
    { label: "Ready to dispatch", hint: "Packed, not yet shipped", href: "/staff/orders?tab=dispatch", count: orders?.dispatch, icon: Truck, acts: can(member, "orders.fulfil") },
  ];

  // Secondary list: low stock when there is some, otherwise the latest receipts, for roles that can see either.
  const side = shows("stock") && (missing("stock") || (stock?.lowSkus.length ?? 0) > 0 || !(shows("receipts") && (receipts?.length ?? 0) > 0)) ? "stock"
    : shows("receipts") ? "receipts" : null;
  const actions = shortcutActions.filter((a) => can(member, a.permission)).slice(0, 2);
  const first = (member.fullName ?? member.email).split(/[\s@]/)[0];

  return <div className="ws-ov">
    <Flash message={params.denied ? "Your role doesn't include that page. Ask an Admin if you need access." : params.password ? "Your password has been changed." : null}
      tone={params.denied ? "critical" : "success"} clear={["denied", "password"]} />
    <PageHeader title={`${greeting()}, ${first}`}
      meta={`${member.roleName} · ${new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: zone })}`}
      actions={actions.length > 0 && <>{actions.map((a, i) =>
        <Link key={a.href} className={"ws-btn" + (i === 0 ? " ws-btn--primary" : "")} href={a.href}><Plus aria-hidden />{a.label}</Link>)}</>} />

    <div className="ws-ov-grid">
      {attention.length > 0 && <section className="ws-card ws-ov-attention" aria-labelledby="ov-attention">
        <div className="ws-ov-head">
          <h2 id="ov-attention">Needs attention</h2>
          {open.length === 0 && <span className="ws-ov-clear">All clear</span>}
        </div>
        {open.length > 0 && <ul className="ws-ov-alerts">{open.map((a) => <li key={a.label}>
          <Link href={a.href} data-tone={a.count === null ? "missing" : a.tone}>
            <a.icon aria-hidden />
            <span className="ws-ov-alert-text"><strong>{a.label}</strong><small>{a.count === null ? "Couldn't load this count" : a.hint}</small></span>
            <span className="ws-ov-alert-count">{a.count ?? "—"}</span>
          </Link>
        </li>)}</ul>}
        {clear.length > 0 && <p className="ws-ov-quiet">
          <span>{open.length === 0 ? "Nothing waiting:" : "Also clear:"}</span>
          {clear.map((a, i) => <span key={a.label}><Link href={a.href}>{a.label}</Link>{i < clear.length - 1 ? " · " : ""}</span>)}
        </p>}
      </section>}

      {shows("orders") && <section className="ws-card ws-ov-pipeline" aria-labelledby="ov-pipeline">
        <div className="ws-ov-head"><h2 id="ov-pipeline">Order pipeline</h2><Link className="ws-link" href="/staff/orders">All orders</Link></div>
        {missing("orders") ? <p className="ws-ov-missing">Order stages couldn&apos;t be loaded. Refresh to try again.</p>
          : <ol className="ws-ov-stages">{stages.map((s) => <li key={s.label}>
            <Link href={s.href} data-busy={(s.count ?? 0) > 0 || undefined}>
              <span className="ws-ov-stage-top"><s.icon aria-hidden />{s.label}</span>
              <strong>{s.count}</strong>
              <small>{s.hint}{!s.acts && " · view only"}</small>
            </Link>
          </li>)}</ol>}
      </section>}

      {shows("today") && <section className="ws-card ws-ov-today" aria-labelledby="ov-today">
        <div className="ws-ov-head"><h2 id="ov-today">Today</h2><span className="ws-ov-note">Since midnight IST</span></div>
        {missing("today") || !today ? <p className="ws-ov-missing">Today&apos;s numbers couldn&apos;t be loaded.</p>
          : <dl className="ws-ov-numbers">
            <div><dt>Orders placed</dt><dd>{today.ordersPlaced}</dd></div>
            <div><dt>Payments confirmed</dt><dd>{today.paymentsConfirmed}</dd>
              {today.paymentsConfirmed > 0 && <dd className="ws-ov-amount">Amount confirmed today: {formatPrice(today.amountConfirmed)}</dd>}</div>
            <div><dt>Orders delivered</dt><dd>{today.ordersDelivered}</dd></div>
          </dl>}
      </section>}

      {shows("orders") && <Card className="ws-ov-recent" title="Recent orders" flush actions={<Link className="ws-link" href="/staff/orders">View all orders</Link>}>
        {missing("orders") || !orders ? <p className="ws-ov-missing">Recent orders couldn&apos;t be loaded.</p>
          : <DataTable caption="Five most recent orders" rows={orders.recent} rowKey={(o) => o.number} params={{}} basePath="/staff/orders" paginate={false}
            empty={<EmptyState title="No orders yet" text="Orders appear here as soon as customers place them." />}
            columns={[
              { key: "order", header: "Order", primary: true, cell: (o) => <PrimaryCell href={"/staff/orders/" + o.number} title={o.number} sub={when(o.placedAt)} /> },
              { key: "customer", header: "Customer", hide: "md", cell: (o) => o.customerName ?? "—" },
              { key: "total", header: "Total", align: "end", cell: (o) => formatPrice(o.amountPayable) },
              { key: "status", header: "Status", cell: (o) => <StatusBadge status={orderStatus(o)} /> },
            ]} />}
      </Card>}

      {side === "stock" && <Card className="ws-ov-side" title="Low stock" count={stock?.low} flush
        actions={<Link className="ws-link" href="/staff/stock?level=low&listing=published">View low stock</Link>}>
        {missing("stock") || !stock ? <p className="ws-ov-missing">Stock couldn&apos;t be loaded.</p>
          : stock.lowSkus.length === 0 ? <p className="ws-ov-empty">No published SKU is down to 2 units or fewer.</p>
          : <ul className="ws-ov-list">{stock.lowSkus.map((s) => <li key={s.sku}>
            <Link href={"/staff/stock/" + encodeURIComponent(s.sku)}>
              <span className="ws-ov-list-main"><strong>{s.productName}</strong>
                <small>{[s.sku, s.size && "Size " + s.size, s.purity, s.weight && s.weight + " g"].filter(Boolean).join(" · ")}</small></span>
              <span className="ws-ov-units">{s.stock} {s.stock === 1 ? "unit" : "units"}</span>
              <StatusBadge status={stockStatus(s.stock)} />
            </Link>
          </li>)}</ul>}
      </Card>}

      {side === "receipts" && <Card className="ws-ov-side" title="Recent stock receipts" flush
        actions={<Link className="ws-link" href="/staff/stock-receipts">View all receipts</Link>}>
        {missing("receipts") || !receipts ? <p className="ws-ov-missing">Stock receipts couldn&apos;t be loaded.</p>
          : receipts.length === 0 ? <p className="ws-ov-empty">No stock received yet.</p>
          : <ul className="ws-ov-list">{receipts.map((r) => <li key={r.reference}>
            <Link href={"/staff/stock-receipts/" + encodeURIComponent(r.reference)}>
              <span className="ws-ov-list-main"><strong>{r.reference}</strong><small>{r.vendorName} · received {day(r.receivedOn)}</small></span>
              <span className="ws-ov-units">{r.units} {r.units === 1 ? "unit" : "units"}</span>
            </Link>
          </li>)}</ul>}
      </Card>}
    </div>
  </div>;
}
