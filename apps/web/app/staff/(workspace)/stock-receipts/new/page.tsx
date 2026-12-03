import { StockReceiptForm } from "@/components/staff/stock-receipt-form";
import { EmptyState } from "@/components/workspace/empty-state";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import { indiaToday } from "@/lib/staff/list";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import type { ListParams } from "@/lib/staff/list";
import type { StockLevel, StockReceiptSummary, Vendor } from "@/lib/stock/types";

export const metadata = { title: "Record stock receipt" };

/** ?product=<slug> starts the receipt with that product's sizes (from Receive stock on the Stock pages). */
export default async function NewStockReceiptPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const member = await requireStaffPage("stock.receive");
  const [vendors, skus, receipts, params] = await Promise.all([
    fetchPageData<Vendor[]>("/staff-api/vendors?status=active", true), fetchPageData<StockLevel[]>("/staff-api/stock", true),
    // Recent receipts, to warn about an invoice number already recorded for the vendor.
    fetchPageData<StockReceiptSummary[]>("/staff-api/stock-receipts", true).catch(() => []), searchParams,
  ]);
  const product = typeof params.product === "string" ? params.product : undefined;
  return <>
    <PageHeader title="Record stock receipt" back={{ href: "/staff/stock-receipts", label: "Stock receipts" }}
      meta="Enter what arrived, as on the vendor's invoice." />
    {vendors.length === 0 ? <div className="ws-card"><EmptyState title="No active vendors"
      text={can(member, "vendors.manage") ? "Add the vendor first, then record what they delivered." : "Ask someone who manages vendors to add one first."}
      action={can(member, "vendors.manage") ? { href: "/staff/vendors/new", label: "Add vendor" } : undefined} /></div>
      : <StockReceiptForm vendors={vendors} skus={skus} receipts={receipts} startWith={product} showCost={can(member, "vendors.cost.view")} today={indiaToday()} />}
  </>;
}
