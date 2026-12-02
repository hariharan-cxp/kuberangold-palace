import Link from "next/link";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { day } from "@/lib/stock/stock-labels";
import type { StockReceiptSummary } from "@/lib/stock/types";

export const metadata = { title: "Stock receipts" };

export default async function StaffStockReceiptsPage({ searchParams }: { searchParams: Promise<{ query?: string }> }) {
  const member = await requireStaffPage("stock.receive", "vendors.manage");
  const view = await searchParams;
  const receipts = await fetchPageData<StockReceiptSummary[]>("/staff-api/stock-receipts?query=" + encodeURIComponent(view.query ?? ""), true);
  return <main className="palace-commerce page-width">
    <StaffNav />
    <div className="palace-title-row"><h1>Stock receipts</h1>
      {can(member, "stock.receive") && <Link href="/staff/stock-receipts/new">Record stock receipt</Link>}</div>
    <p>Goods received from vendors. A saved receipt can&apos;t be changed; fix a mistake with a stock adjustment in Stock.</p>
    <form className="palace-filters" role="search">
      <label>Search<input name="query" defaultValue={view.query} placeholder="KP-GRN number, vendor, invoice no. or SKU" /></label>
      <button>Search</button>
    </form>
    {receipts.length === 0 ? <p>No stock receipts{view.query ? " match" : " yet"}.</p> : <div className="palace-table"><table>
      <thead><tr><th>Receipt</th><th>Vendor</th><th>Vendor invoice</th><th>Received</th><th>SKUs</th><th>Units</th><th>Recorded by</th></tr></thead>
      <tbody>{receipts.map((r) => <tr key={r.reference}>
        <td><Link href={"/staff/stock-receipts/" + r.reference}>{r.reference}</Link></td><td>{r.vendorName}</td><td>{r.supplierReference}</td>
        <td>{day(r.receivedOn)}</td><td>{r.lineCount}</td><td>{r.totalQuantity}</td><td>{r.createdBy}</td>
      </tr>)}</tbody>
    </table></div>}
  </main>;
}
