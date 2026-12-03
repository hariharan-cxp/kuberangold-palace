import type { TaxParty, TaxSnapshot } from "@/lib/order/types";

const rupees = (value: string) => "₹" + Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (value: string) => new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const party = (p: TaxParty) => [p.line1, p.line2, p.city, p.state && p.pin ? `${p.state} ${p.pin}` : p.state].filter(Boolean).join(", ");

/**
 * A tax invoice or credit note, printed from its frozen snapshot. Prices include GST at 3%; the tax is CGST + SGST
 * when the billing state is the seller's, otherwise IGST. The owner's accountant must confirm the format before launch.
 */
export function TaxDocument({ kind, number, issuedAt, snapshot }: { kind: "invoice" | "credit_note"; number: string; issuedAt: string; snapshot: TaxSnapshot }) {
  const t = snapshot.totals;
  const intra = snapshot.intraState;
  return <article className="palace-tax-doc">
    <header>
      <div><h2>{kind === "invoice" ? "Tax invoice" : "Credit note"}</h2>
        <p><strong>{number}</strong> · {day(issuedAt)}</p>
        <p>Order {snapshot.orderNumber}{snapshot.orderDate ? " · placed " + day(snapshot.orderDate) : ""}
          {snapshot.invoiceNumber ? <><br />Against invoice {snapshot.invoiceNumber}</> : null}
          {snapshot.reason ? <><br />{snapshot.reason}</> : null}</p></div>
      <div className="palace-tax-seller"><strong>{snapshot.seller.legalName}</strong><br />{snapshot.seller.address}<br />{snapshot.seller.state}
        <br />GSTIN {snapshot.seller.gstin}{snapshot.seller.pan ? <><br />PAN {snapshot.seller.pan}</> : null}</div>
    </header>
    <div className="palace-tax-parties">
      <div><h3>Bill to</h3><p><strong>{snapshot.billing.fullName}</strong><br />{party(snapshot.billing)}</p></div>
      {snapshot.shipping && <div><h3>Ship to</h3><p><strong>{snapshot.shipping.fullName}</strong><br />{party(snapshot.shipping)}</p></div>}
      <div><h3>Place of supply</h3><p>{snapshot.placeOfSupply}</p></div>
    </div>
    <div className="palace-tax-table"><table>
      <thead><tr><th>Description</th><th>HSN/SAC</th><th>Qty</th><th>Taxable value</th>
        {intra ? <><th>CGST {Number(snapshot.gstRate) / 2}%</th><th>SGST {Number(snapshot.gstRate) / 2}%</th></> : <th>IGST {snapshot.gstRate}%</th>}<th>Total</th></tr></thead>
      <tbody>{snapshot.lines.map((line, i) => <tr key={i}>
        <td>{line.description}{line.sku ? <><br /><small>{line.sku}</small></> : null}
          {line.huids && line.huids.length > 0 ? <><br /><small>HUID {line.huids.join(", ")}</small></> : null}</td>
        <td>{line.hsn}</td><td>{line.quantity}</td><td>{rupees(line.taxableValue)}</td>
        {intra ? <><td>{rupees(line.cgst)}</td><td>{rupees(line.sgst)}</td></> : <td>{rupees(line.igst)}</td>}<td>{rupees(line.total)}</td>
      </tr>)}</tbody>
      <tfoot><tr><th colSpan={3}>Total</th><th>{rupees(t.taxableValue)}</th>
        {intra ? <><th>{rupees(t.cgst)}</th><th>{rupees(t.sgst)}</th></> : <th>{rupees(t.igst)}</th>}<th>{rupees(t.total)}</th></tr></tfoot>
    </table></div>
    <p className="palace-tax-note">Prices include GST. {kind === "invoice" ? "This is a computer-generated invoice." : "This credit note reduces the invoice above."}</p>
  </article>;
}
