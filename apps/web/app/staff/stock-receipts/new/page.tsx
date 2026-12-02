import Link from "next/link";
import { StaffNav } from "@/components/staff/staff-nav";
import { StockReceiptForm } from "@/components/staff/stock-receipt-form";
import { fetchPageData } from "@/lib/api/palace-api";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import type { StockLevel, Vendor } from "@/lib/stock/types";

export const metadata = { title: "Record stock receipt" };

export default async function StaffNewStockReceiptPage() {
  const member = await requireStaffPage("stock.receive");
  const [vendors, skus] = await Promise.all([
    fetchPageData<Vendor[]>("/staff-api/vendors?status=active", true), fetchPageData<StockLevel[]>("/staff-api/stock", true),
  ]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return <main className="palace-commerce page-width">
    <StaffNav />
    <p><Link href="/staff/stock-receipts">← Stock receipts</Link></p>
    <h1>Record stock receipt</h1>
    <p>Enter what arrived, as on the vendor&apos;s invoice. Saving adds the stock straight away and can&apos;t be undone except by an adjustment.</p>
    {vendors.length === 0
      ? <p>There are no active vendors. {can(member, "vendors.manage") ? <Link href="/staff/vendors?new=1">Add a vendor</Link> : "Ask someone who manages vendors to add one."} first.</p>
      : <StockReceiptForm vendors={vendors} skus={skus} showCost={can(member, "vendors.cost.view")} today={today} />}
  </main>;
}
