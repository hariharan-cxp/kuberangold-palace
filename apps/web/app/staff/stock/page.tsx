import Link from "next/link";
import { StaffNav } from "@/components/staff/staff-nav";
import { StockAdjustmentForm } from "@/components/staff/stock-adjustment-form";
import { fetchPageData } from "@/lib/api/palace-api";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { movementLabels, signed, when } from "@/lib/stock/stock-labels";
import type { StockLevel, StockMovement } from "@/lib/stock/types";

export const metadata = { title: "Stock" };

/** Stock on hand per SKU. Choosing a SKU shows its full history and, with stock.adjust, the adjustment form. */
export default async function StaffStockPage({ searchParams }: { searchParams: Promise<{ query?: string; sku?: string; adjusted?: string }> }) {
  const member = await requireStaffPage("stock.adjust", "stock.receive", "catalog.manage");
  const view = await searchParams;
  const levels = await fetchPageData<StockLevel[]>("/staff-api/stock?query=" + encodeURIComponent(view.query ?? ""), true);
  const selected = view.sku ? (await fetchPageData<StockLevel[]>("/staff-api/stock?query=" + encodeURIComponent(view.sku), true)).find((l) => l.sku === view.sku) : undefined;
  const history = selected ? await fetchPageData<StockMovement[]>(`/staff-api/stock/${encodeURIComponent(selected.sku)}/movements`, true) : [];
  return <main className="palace-commerce page-width">
    <StaffNav />
    <div className="palace-title-row"><h1>Stock</h1>
      {can(member, "stock.receive") && <Link href="/staff/stock-receipts/new">Record stock receipt</Link>}</div>
    <p>Stock goes up with stock receipts and changes otherwise only through adjustments with a reason, so every unit can be traced.</p>

    {selected && <section aria-labelledby="sku-title" className="palace-stock-detail">
      <h2 id="sku-title">{selected.productName}{selected.size ? " · " + selected.size : ""} <small>{selected.sku}</small></h2>
      <p className="palace-stock-count"><strong>{selected.stock}</strong> in stock</p>
      {view.adjusted && <p role="status">Adjustment recorded.</p>}
      {can(member, "stock.adjust") && <StockAdjustmentForm key={history[0]?.id} sku={selected.sku} stock={selected.stock} />}
      <h3>Stock history</h3>
      <div className="palace-table"><table>
        <thead><tr><th>When</th><th>Change</th><th>Stock after</th><th>Type</th><th>Reference</th><th>Reason</th><th>By</th></tr></thead>
        <tbody>{history.map((m) => <tr key={m.id}>
          <td>{when(m.createdAt)}</td><td className={m.change < 0 ? "palace-negative" : undefined}>{signed(m.change)}</td><td>{m.stockAfter}</td>
          <td>{movementLabels[m.kind]}</td>
          <td>{m.reference?.startsWith("KP-GRN-") ? <Link href={"/staff/stock-receipts/" + m.reference}>{m.reference}</Link> : m.reference ?? "—"}</td>
          <td>{m.reason}</td><td>{m.actor}</td>
        </tr>)}</tbody>
      </table></div>
      <p><Link href={"/staff/stock" + (view.query ? "?query=" + encodeURIComponent(view.query) : "")}>Close</Link></p>
    </section>}

    <form className="palace-filters" role="search">
      <label>Search<input name="query" defaultValue={view.query} placeholder="SKU or product name" /></label>
      <button>Search</button>
    </form>
    {levels.length === 0 ? <p>No SKUs match.</p> : <div className="palace-table"><table>
      <thead><tr><th>Product</th><th>SKU</th><th>Status</th><th>In stock</th><th>Last change</th><th></th></tr></thead>
      <tbody>{levels.map((l) => <tr key={l.sku} aria-current={l.sku === selected?.sku ? "true" : undefined}>
        <td>{l.productName}{l.size ? <small> · {l.size}</small> : null}</td><td><code>{l.sku}</code></td>
        <td>{l.productStatus === "published" ? "Published" : "Draft"}</td>
        <td>{l.stock === 0 ? <strong className="palace-negative">0</strong> : l.stock}</td>
        <td>{l.lastMovementAt ? when(l.lastMovementAt) : "—"}</td>
        <td><Link href={"?sku=" + encodeURIComponent(l.sku) + (view.query ? "&query=" + encodeURIComponent(view.query) : "")}>
          {can(member, "stock.adjust") ? "History and adjust" : "History"}</Link></td>
      </tr>)}</tbody>
    </table></div>}
  </main>;
}
