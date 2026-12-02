import { StockReceiptForm } from "@/components/staff/stock-receipt-form";
import { EmptyState } from "@/components/workspace/empty-state";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import { indiaToday } from "@/lib/staff/list";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import type { StockLevel, Vendor } from "@/lib/stock/types";

export const metadata = { title: "Record stock receipt" };

export default async function NewStockReceiptPage() {
  const member = await requireStaffPage("stock.receive");
  const [vendors, skus] = await Promise.all([
    fetchPageData<Vendor[]>("/staff-api/vendors?status=active", true), fetchPageData<StockLevel[]>("/staff-api/stock", true),
  ]);
  return <>
    <PageHeader title="Record stock receipt" back={{ href: "/staff/stock-receipts", label: "Stock receipts" }}
      meta="Enter what arrived, as on the vendor's invoice." />
    {vendors.length === 0 ? <div className="ws-card"><EmptyState title="No active vendors"
      text={can(member, "vendors.manage") ? "Add the vendor first, then record what they delivered." : "Ask someone who manages vendors to add one first."}
      action={can(member, "vendors.manage") ? { href: "/staff/vendors/new", label: "Add vendor" } : undefined} /></div>
      : <StockReceiptForm vendors={vendors} skus={skus} showCost={can(member, "vendors.cost.view")} today={indiaToday()} />}
  </>;
}
