import Link from "next/link";
import { Card, DescriptionList, DetailLayout, Note } from "@/components/workspace/card";
import { DataTable } from "@/components/workspace/data-table";
import { PageHeader } from "@/components/workspace/page-header";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { day, when } from "@/lib/stock/stock-labels";
import type { StockReceipt } from "@/lib/stock/types";

export const metadata = { title: "Stock receipt" };

export default async function StockReceiptPage({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<{ saved?: string }> }) {
  const member = await requireStaffPage("stock.receive", "vendors.manage");
  const [{ reference }, view] = await Promise.all([params, searchParams]);
  const receipt = await fetchPageData<StockReceipt>("/staff-api/stock-receipts/" + encodeURIComponent(reference), true);
  const showCost = can(member, "vendors.cost.view");
  type Line = StockReceipt["lines"][number];
  return <>
    <Flash message={view.saved ? `Receipt saved. ${receipt.totalQuantity} unit${receipt.totalQuantity === 1 ? "" : "s"} added to stock.` : null} clear={["saved"]} />
    <PageHeader title={receipt.reference} back={{ href: "/staff/stock-receipts", label: "Stock receipts" }}
      meta={`Received ${day(receipt.receivedOn)} from ${receipt.vendorName}`} />
    <DetailLayout
      main={<Card title="Items" count={receipt.lines.length} flush>
        <DataTable caption="Items received" rows={receipt.lines} rowKey={(l: Line) => l.sku} params={{}} basePath={"/staff/stock-receipts/" + receipt.reference} paginate={false}
          columns={[
            { key: "product", header: "Product", primary: true, cell: (l: Line) => <span className="ws-primary-cell">
              <Link href={"/staff/stock/" + encodeURIComponent(l.sku)}>{l.productName}{l.size ? " · " + l.size : ""}</Link><small className="ws-mono">{l.sku}</small></span> },
            { key: "qty", header: "Quantity", align: "end", cell: (l: Line) => l.quantity },
            ...(showCost ? [
              { key: "cost", header: "Cost per unit", align: "end" as const, cell: (l: Line) => l.unitCost ? formatPrice(l.unitCost) : "—" },
              { key: "line", header: "Line cost", align: "end" as const, cell: (l: Line) => l.unitCost ? formatPrice((Number(l.unitCost) * l.quantity).toFixed(2)) : "—" },
            ] : []),
          ]}
          footer={<tfoot><tr><th>Total</th><th data-align="end">{receipt.totalQuantity} units</th>
            {showCost && <><th /><th data-align="end">{receipt.totalCost ? formatPrice(receipt.totalCost) : "—"}</th></>}</tr></tfoot>} />
      </Card>}
      side={<>
        <Card title="Details">
          <DescriptionList single items={[
            ["Vendor", can(member, "vendors.manage") ? <Link className="ws-link" href={"/staff/vendors/" + receipt.vendorReference}>{receipt.vendorName}</Link> : receipt.vendorName, receipt.vendorReference],
            ["Vendor invoice", receipt.supplierReference], ["Received on", day(receipt.receivedOn)],
            ["Recorded", when(receipt.createdAt), "by " + (receipt.createdByName || receipt.createdBy)], receipt.notes ? ["Notes", receipt.notes] : null,
          ]} />
        </Card>
        <Note>Saved receipts can&apos;t be edited. To correct a quantity, adjust the SKU&apos;s stock with the reason <strong>Correcting a stock receipt</strong>.</Note>
      </>} />
  </>;
}
