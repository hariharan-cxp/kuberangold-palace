"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { fetchAsCustomer, safeNext } from "@/lib/account/customer-api";
import { PalaceApiError } from "@/lib/api/palace-api";
import type { CustomerAddress } from "@/lib/account/types";

export type AddressFormState = { error?: string; values?: Record<string, string> };

export async function customerSaveAddress(_: AddressFormState, data: FormData): Promise<AddressFormState> {
  const value = (key: string) => String(data.get(key) ?? "").trim();
  const id = value("id");
  const address: CustomerAddress = {
    fullName: value("fullName"), mobile: value("mobile"), line1: value("line1"), line2: value("line2"),
    landmark: value("landmark") || null, city: value("city"), state: value("state"), pin: value("pin"),
    isDefault: data.get("isDefault") === "on", addressType: value("addressType") === "work" ? "work" : "home",
  };
  try {
    await fetchAsCustomer<CustomerAddress>("/customer-api/addresses" + (id ? "/" + encodeURIComponent(id) : ""), {
      method: id ? "PUT" : "POST", body: JSON.stringify(address),
    });
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 401) redirect("/account/sign-in?next=/account/addresses");
    return {
      error: error instanceof PalaceApiError ? error.message : "Palace couldn't save this address. Try again.",
      values: Object.fromEntries([...data.entries()].map(([key, entry]) => [key, String(entry)])),
    };
  }
  redirect(safeNext(value("next") || "/account/addresses?saved=1"));
}

export async function customerRemoveAddress(data: FormData) {
  try {
    await fetchAsCustomer("/customer-api/addresses/" + encodeURIComponent(String(data.get("id") ?? "")), { method: "DELETE" });
  } catch (error) {
    if (!(error instanceof PalaceApiError) || error.status !== 404) throw error;
  }
  refresh();
}
