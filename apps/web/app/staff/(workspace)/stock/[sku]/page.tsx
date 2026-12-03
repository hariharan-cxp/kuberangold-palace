import Link from "next/link";
import { notFound } from "next/navigation";
import { ClipboardList, ImageOff, Package, SlidersHorizontal } from "lucide-react";
import { Card, DescriptionList, DetailLayout } from "@/components/workspace/card";
import { DataTable } from "@/components/workspace/data-table";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import type { ListParams } from "@/lib/staff/list";
import { can, requireStaffPage } from "@/lib/staff/staff-access";
import { productStatus, stockStatus } from "@/lib/staff/status";
import { movementLabels, signed, when } from "@/lib/stock/stock-labels";
import type { StockLevel, StockMovement } from "@/lib/stock/types";

export const metadata = { title: "Stock" };

const referenceHref = (reference?: string | null) => !reference ? null : reference.startsWith("KP-GRN-") ? "/staff/stock-receipts/" + reference
  : reference.startsWith("KP-ORD-") ? "/staff/orders/" + reference : reference.startsWith("KP-RET-") ? "/staff/returns/" + reference : null;

/** One SKU: units on hand and the full history of every change. */
export default async function StockSkuPage({ params, searchParams }: { params: Promise<{ sku: string }>; searchParams: Promise<ListParams> }) {
  const member = await requireStaffPage("stock.adjust", "stock.receive", "catalog.manage");
  const [{ sku: raw }, query] = await Promise.all([params, searchParams]);
  const sku = decodeURIComponent(raw);
  const level = (await fetchPageData<StockLevel[]>("/staff-api/stock?query=" + encodeURIComponent(sku), true)).find((l) => l.sku === sku);
  if (!level) notFound();
  const history = await fetchPageData<StockMovement[]>(`/staff-api/stock/${encodeURIComponent(sku)}/movements`, true);
  const base = "/staff/stock/" + encodeURIComponent(sku);
  return <>
    <Flash message={query.adjusted ? "Adjustment recorded." : null} clear={["adjusted"]} />
    <PageHeader title={level.productName + (level.size ? " · " + level.size : "")} back={{ href: "/staff/stock", label: "Stock" }}
      badge={<StatusBadge status={stockStatus(level.stock, level.lowStockAt)} />} meta={<span className="ws-mono">{sku}</span>}
      actions={<>
        {can(member, "catalog.manage") && <Link className="ws-btn" href={"/staff/products/" + level.productSlug}><Package aria-hidden />View product</Link>}
        {can(member, "stock.adjust") && <Link className="ws-btn" href={base + "/adjust"}><SlidersHorizontal aria-hidden />Adjust stock</Link>}
        {can(member, "stock.receive") && <Link className="ws-btn ws-btn--primary" href={"/staff/stock-receipts/new?product=" + encodeURIComponent(level.productSlug)}>
          <ClipboardList aria-hidden />Receive stock</Link>}
      </>} />
    <DetailLayout
      main={<Card title="Stock history" count={history.length} flush>
        <DataTable caption="Stock history" rows={history} rowKey={(m) => String(m.id)} params={query} basePath={base}
          columns={[
            { key: "when", header: "When", primary: true, cell: (m) => <><strong>{movementLabels[m.kind]}</strong><small>{when(m.createdAt)}</small></> },
            { key: "change", header: "Change", align: "end", cell: (m) => <span className={m.change < 0 ? "ws-negative" : undefined}>{signed(m.change)}</span> },
            { key: "after", header: "Stock after", align: "end", cell: (m) => m.stockAfter },
            { key: "ref", header: "Reference", cell: (m) => { const href = referenceHref(m.reference); return href ? <Link className="ws-link" href={href}>{m.reference}</Link> : m.reference ?? "—"; } },
            { key: "reason", header: "Reason", hide: "md", cell: (m) => m.reason || "—" },
            { key: "by", header: "By", hide: "md", cell: (m) => m.actorName || m.actor },
          ]} />
      </Card>}
      side={<>
        <Card title="Product" flush>
          <div className="ws-sku-photo">{level.image ? <img src={level.image} alt={level.productName} /> : <ImageOff aria-hidden />}</div>
        </Card>
        <Card title="In stock">
          <p className="ws-big-number">{level.stock}</p>
          <p className="ws-muted" style={{ marginBottom: 0 }}>units available to sell{level.lowStockAt ? ` · Low at ${level.lowStockAt} or fewer` : " · low-stock alert off"}</p>
        </Card>
        <Card title="Details">
          <DescriptionList single items={[
            ["Product", level.productName], ["Size", level.size ?? "—"], ["Product status", <StatusBadge key="s" status={productStatus(level.productStatus)} />],
            ["Last change", level.lastMovementAt ? when(level.lastMovementAt) : "—"],
          ]} />
        </Card>
      </>} />
  </>;
}
