import Link from "next/link";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { day, when } from "@/lib/stock/stock-labels";
import type { StockReceipt } from "@/lib/stock/types";

export const metadata = { title: "Stock receipt" };

export default async function StaffStockReceiptPage({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<{ saved?: string }> }) {
  const member = await requireStaffPage("stock.receive", "vendors.manage");
  const [{ reference }, view] = await Promise.all([params, searchParams]);
  const receipt = await fetchPageData<StockReceipt>("/staff-api/stock-receipts/" + encodeURIComponent(reference), true);
  const showCost = can(member, "vendors.cost.view");
  return <main className="palace-commerce page-width">
    <StaffNav />
    <p><Link href="/staff/stock-receipts">← Stock receipts</Link></p>
    <h1>{receipt.reference}</h1>
    {view.saved && <p role="status">Receipt saved. {receipt.totalQuantity} unit{receipt.totalQuantity === 1 ? "" : "s"} added to stock.</p>}
    <dl className="palace-facts">
      <div><dt>Vendor</dt><dd>{can(member, "vendors.manage") ? <Link href={"/staff/vendors?vendor=" + receipt.vendorReference}>{receipt.vendorName}</Link> : receipt.vendorName} <small>{receipt.vendorReference}</small></dd></div>
      <div><dt>Vendor invoice</dt><dd>{receipt.supplierReference}</dd></div>
      <div><dt>Received on</dt><dd>{day(receipt.receivedOn)}</dd></div>
      <div><dt>Recorded</dt><dd>{when(receipt.createdAt)} by {receipt.createdBy}</dd></div>
      {receipt.notes && <div><dt>Notes</dt><dd>{receipt.notes}</dd></div>}
    </dl>
    <div className="palace-table"><table>
      <thead><tr><th>Product</th><th>SKU</th><th>Quantity</th>{showCost && <><th>Cost per unit</th><th>Line cost</th></>}</tr></thead>
      <tbody>{receipt.lines.map((l) => <tr key={l.sku}>
        <td>{l.productName}{l.size ? <small> · {l.size}</small> : null}</td>
        <td><Link href={"/staff/stock?sku=" + encodeURIComponent(l.sku)}><code>{l.sku}</code></Link></td><td>{l.quantity}</td>
        {showCost && <><td>{l.unitCost ? formatPrice(l.unitCost) : "—"}</td><td>{l.unitCost ? formatPrice((Number(l.unitCost) * l.quantity).toFixed(2)) : "—"}</td></>}
      </tr>)}</tbody>
      <tfoot><tr><th colSpan={2}>Total</th><th>{receipt.totalQuantity}</th>{showCost && <><th></th><th>{receipt.totalCost ? formatPrice(receipt.totalCost) : "—"}</th></>}</tr></tfoot>
    </table></div>
    <p className="palace-hint">Saved receipts can&apos;t be edited. To correct a quantity, record a stock adjustment on the SKU with the reason &ldquo;Correcting a stock receipt&rdquo;.</p>
  </main>;
}
