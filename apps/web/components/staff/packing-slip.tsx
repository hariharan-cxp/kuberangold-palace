import type { StaffOrderDetail } from "@/lib/staff/order-types";

const placed = (at: string) => new Date(at).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

/**
 * A printable packing slip: ship-to address, each item with photo, size and quantity, boxes to tick and HUIDs, and the
 * staff notes, so the packer can check the parcel. No prices: the tax invoice is issued at dispatch.
 */
export function PackingSlip({ detail }: { detail: StaffOrderDetail }) {
  const { order, packing, notes = [] } = detail;
  const a = order.shippingAddress;
  const units = order.lines.reduce((sum, l) => sum + l.quantity, 0);
  return <article className="ws-slip">
    <header className="ws-slip-head">
      <div><strong className="ws-slip-brand">Kuberangold Palace</strong><span>Packing slip</span></div>
      <div className="ws-slip-number"><strong>{order.number}</strong><span>Placed {placed(order.placedAt)}</span></div>
    </header>
    <section className="ws-slip-address">
      <h2>Ship to</h2>
      <p><strong>{a.fullName}</strong><br />{a.line1}{a.line2 ? <><br />{a.line2}</> : null}{a.landmark ? <><br />Near {a.landmark}</> : null}
        <br />{a.city}, {a.state} {a.pin}<br />Phone {a.mobile}</p>
    </section>
    <table className="ws-slip-items">
      <thead><tr><th aria-label="Packed" /><th>Item</th><th>Size</th><th className="ws-num">Qty</th><th>HUID</th></tr></thead>
      <tbody>{order.lines.map((l) => <tr key={l.sku}>
        <td><span className="ws-slip-box" aria-hidden /></td>
        <td><span className="ws-slip-item">{l.image ? <img src={l.image} alt="" /> : null}<span><strong>{l.name}</strong><small>{l.sku}</small></span></span></td>
        <td>{l.size}</td>
        <td className="ws-num"><strong>{l.quantity}</strong></td>
        <td>{packing.huids[l.sku]?.length ? <span className="ws-mono">{packing.huids[l.sku]!.join(", ")}</span>
          : Array.from({ length: l.quantity }, (_, i) => <span key={i} className="ws-slip-line" />)}</td>
      </tr>)}</tbody>
      <tfoot><tr><td /><td colSpan={2}>{order.lines.length} item{order.lines.length === 1 ? "" : "s"}</td><td className="ws-num"><strong>{units}</strong></td><td /></tr></tfoot>
    </table>
    {notes.length > 0 && <section className="ws-slip-notes"><h2>Staff notes</h2>
      <ul>{notes.map((n, i) => <li key={i}>{n.body}</li>)}</ul></section>}
    <footer className="ws-slip-sign"><span>Packed by</span><span>Checked by</span><span>Date</span></footer>
  </article>;
}
