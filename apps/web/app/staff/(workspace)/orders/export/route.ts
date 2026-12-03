import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";
import type { StaffOrderRow } from "@/lib/staff/order-types";

/** A CSV cell: quoted, with quotes doubled, and a leading = + - @ neutralised so spreadsheets don't run it as a formula. */
const cell = (value: unknown) => {
  const text = value == null ? "" : String(value);
  return '"' + (/^[=+\-@]/.test(text) ? "'" + text : text).replace(/"/g, '""') + '"';
};
const day = (at: string) => new Date(at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" });

/** Orders as CSV, with the same filters as the Orders list (stage, search, dates, payment method). At most 5,000 rows. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (key: string) => url.searchParams.get(key) ?? "";
  const query = new URLSearchParams({ stage: q("tab"), query: q("query"), method: q("method"), limit: "5000" });
  if (/^\d{4}-\d{2}-\d{2}$/.test(q("from"))) query.set("from", q("from"));
  if (/^\d{4}-\d{2}-\d{2}$/.test(q("to"))) query.set("to", q("to"));
  let rows: StaffOrderRow[];
  try {
    rows = await fetchPalaceApi<StaffOrderRow[]>("/staff-api/orders?" + query, undefined, true);
  } catch (error) {
    const status = error instanceof PalaceApiError ? error.status : 503;
    return new Response(error instanceof PalaceApiError ? error.message : "Palace is unavailable.", { status });
  }
  const header = ["Order", "Placed (IST)", "Status", "Fulfilment", "Customer number", "Customer", "Items", "Item total", "Delivery fee",
    "Tax included", "Total", "Payment method", "Ship to PIN", "Ship to state", "Invoice"];
  const lines = rows.map((o) => [o.number, day(o.placedAt), o.status, o.fulfilmentStatus ?? "", o.customerReference, o.customerName ?? "", o.itemCount,
    o.itemTotal ?? "", o.deliveryFee ?? "", o.taxTotal ?? "", o.amountPayable, o.paymentMethod ?? "", o.shipPin ?? "", o.shipState ?? "", o.invoiceNumber ?? ""]);
  const csv = "﻿" + [header, ...lines].map((line) => line.map(cell).join(",")).join("\r\n") + "\r\n";
  const stamp = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return new Response(csv, { headers: {
    "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="palace-orders-${stamp}.csv"`, "Cache-Control": "no-store",
  } });
}
