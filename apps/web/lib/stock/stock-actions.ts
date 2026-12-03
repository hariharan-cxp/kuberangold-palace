"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";
import type { StockReceipt, Vendor } from "@/lib/stock/types";

export type StockFormState = { error?: string; saved?: string };
const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const failure = (error: unknown): StockFormState => ({ error: error instanceof PalaceApiError ? error.message : "Palace could not save this change." });

export async function staffSaveVendor(_: StockFormState, data: FormData): Promise<StockFormState> {
  const reference = text(data, "reference");
  const body = {
    version: Number(text(data, "version") || 0), name: text(data, "name"), gstin: text(data, "gstin"), contactPerson: text(data, "contactPerson"),
    phone: text(data, "phone"), email: text(data, "email"), city: text(data, "city"), notes: text(data, "notes"),
  };
  let saved: Vendor;
  try {
    saved = await fetchPalaceApi<Vendor>(reference ? "/staff-api/vendors/" + encodeURIComponent(reference) : "/staff-api/vendors",
      { method: reference ? "PUT" : "POST", body: JSON.stringify(body) }, true);
  } catch (error) {
    return failure(error);
  }
  redirect(`/staff/vendors/${saved.reference}?saved=${reference ? "updated" : "added"}`);
}

/** The vendor's Active switch, from the list or the vendor's page. */
export async function staffSetVendorActive(_: StockFormState, data: FormData): Promise<StockFormState> {
  const reference = text(data, "reference");
  const active = text(data, "active") === "true";
  try {
    await fetchPalaceApi(`/staff-api/vendors/${encodeURIComponent(reference)}/active`, { method: "PUT", body: JSON.stringify({ active }) }, true);
  } catch (error) {
    return failure(error);
  }
  refresh();
  return { saved: `${text(data, "name") || reference} ${active ? "activated" : "deactivated"}.` };
}

/** Records a stock receipt. Lines arrive as parallel sku / quantity / unitCost fields; blank rows are skipped. */
export async function staffRecordReceipt(_: StockFormState, data: FormData): Promise<StockFormState> {
  const skus = data.getAll("sku").map((v) => String(v).trim());
  const quantities = data.getAll("quantity").map((v) => String(v).trim());
  const costs = data.getAll("unitCost").map((v) => String(v).trim());
  // The form lists every size of each product picked; sizes with no quantity didn't arrive and are left out.
  const lines = skus.map((sku, i) => ({ sku, quantity: /^\d+$/.test(quantities[i] ?? "") ? Number(quantities[i]) : null, unitCost: costs[i] || null, entered: quantities[i] ?? "" }))
    .filter((line) => line.sku && line.entered !== "").map(({ entered: _, ...line }) => line);
  let saved: StockReceipt;
  try {
    saved = await fetchPalaceApi<StockReceipt>("/staff-api/stock-receipts", { method: "POST", body: JSON.stringify({
      vendorReference: text(data, "vendorReference"), supplierReference: text(data, "supplierReference"),
      receivedOn: text(data, "receivedOn") || null, notes: text(data, "notes"), lines,
    }) }, true);
  } catch (error) {
    return failure(error);
  }
  redirect("/staff/stock-receipts/" + saved.reference + "?saved=1");
}

export async function staffAdjustStock(_: StockFormState, data: FormData): Promise<StockFormState> {
  const sku = text(data, "sku");
  const amount = text(data, "amount");
  if (!/^\d+$/.test(amount) || Number(amount) === 0) return { error: "Enter how many units, for example 2." };
  const change = text(data, "direction") === "remove" ? -Number(amount) : Number(amount);
  try {
    await fetchPalaceApi(`/staff-api/stock/${encodeURIComponent(sku)}/adjustments`,
      { method: "POST", body: JSON.stringify({ change, reason: text(data, "reason") }) }, true);
  } catch (error) {
    return failure(error);
  }
  redirect("/staff/stock/" + encodeURIComponent(sku) + "?adjusted=1");
}
