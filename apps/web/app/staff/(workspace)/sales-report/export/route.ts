import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";
import type { SalesReport } from "../page";

const cell = (value: unknown) => {
  const text = value == null ? "" : String(value);
  return '"' + (/^[=+\-@]/.test(text) ? "'" + text : text).replace(/"/g, '""') + '"';
};

/** The Sales report as CSV: totals, then each day, category, payment method and top product. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? "", to = url.searchParams.get("to") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return new Response("Choose the dates.", { status: 400 });
  let r: SalesReport;
  try {
    r = await fetchPalaceApi<SalesReport>(`/staff-api/reports/sales?from=${from}&to=${to}`, undefined, true);
  } catch (error) {
    return new Response(error instanceof PalaceApiError ? error.message : "Palace is unavailable.", { status: error instanceof PalaceApiError ? error.status : 503 });
  }
  const t = r.totals;
  const rows: unknown[][] = [
    ["Kuberangold Palace sales report", `${from} to ${to}`], [],
    ["Paid orders", t.orders], ["Items sold", t.units], ["Sales (₹)", t.sales], ["Average order (₹)", t.averageOrder], ["Delivery fees (₹)", t.deliveryFees],
    ["GST included (₹)", t.tax], ["Cancelled orders", t.cancelledOrders], ["Cancelled amount (₹)", t.cancelled], ["Refunds paid out (₹)", t.refunds], ["Net sales (₹)", t.net], [],
    ["Day", "Orders", "Sales (₹)"], ...r.days.map((d) => [d.day, d.orders, d.sales]), [],
    ["Category", "Items", "Sales (₹)"], ...r.categories.map((c) => [c.name, c.count, c.amount]), [],
    ["Payment method", "Payments", "Amount (₹)"], ...r.methods.map((m) => [m.name, m.count, m.amount]), [],
    ["Top product", "Items", "Sales (₹)"], ...r.products.map((p) => [p.name, p.count, p.amount]),
  ];
  return new Response("﻿" + rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n", { headers: {
    "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="palace-sales-${from}-to-${to}.csv"`, "Cache-Control": "no-store",
  } });
}
