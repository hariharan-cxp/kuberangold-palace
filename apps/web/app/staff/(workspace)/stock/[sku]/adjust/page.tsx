import { notFound } from "next/navigation";
import { StockAdjustmentForm } from "@/components/staff/stock-adjustment-form";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { StockLevel } from "@/lib/stock/types";

export const metadata = { title: "Adjust stock" };

export default async function AdjustStockPage({ params }: { params: Promise<{ sku: string }> }) {
  await requireStaffPage("stock.adjust");
  const sku = decodeURIComponent((await params).sku);
  const level = (await fetchPageData<StockLevel[]>("/staff-api/stock?query=" + encodeURIComponent(sku), true)).find((l) => l.sku === sku);
  if (!level) notFound();
  return <>
    <PageHeader title="Adjust stock" back={{ href: "/staff/stock/" + encodeURIComponent(sku), label: sku }}
      meta={`${level.productName}${level.size ? " · " + level.size : ""} · ${sku}`} />
    <StockAdjustmentForm sku={sku} stock={level.stock} name={level.productName + (level.size ? " (" + level.size + ")" : "")} />
  </>;
}
