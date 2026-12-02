"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fetchPalaceApi, PalaceApiError, staffSessionCookie } from "@/lib/api/palace-api";
import type { Collection, StaffProduct } from "@/lib/catalog/types";

export type StaffFormState = { error?: string };
const value = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const errorState = (error: unknown): StaffFormState => ({
  error: error instanceof PalaceApiError ? error.message : "Palace could not save this request.",
});

export async function staffSignIn(_: StaffFormState, data: FormData): Promise<StaffFormState> {
  try {
    const { token } = await fetchPalaceApi<{ token: string }>("/staff-api/session", {
      method: "POST",
      body: JSON.stringify({ email: value(data, "email"), password: String(data.get("password") ?? "") }),
    });
    (await cookies()).set(staffSessionCookie, token, {
      httpOnly: true, secure: process.env.PALACE_INSECURE_LOCAL_STAFF_COOKIE !== "true" && process.env.NODE_ENV === "production",
      sameSite: "strict", path: "/", maxAge: 8 * 3600,
    });
  } catch (error) {
    return errorState(error);
  }
  redirect("/staff");
}

export async function staffSignOut() {
  try {
    await fetchPalaceApi("/staff-api/session", { method: "DELETE" }, true);
  } catch (error) {
    if (!(error instanceof PalaceApiError) || error.status !== 401) throw error;
  }
  (await cookies()).delete(staffSessionCookie);
  redirect("/staff/sign-in");
}

export async function saveProduct(previous: StaffFormState, data: FormData): Promise<StaffFormState> {
  const slug = value(data, "slug");
  const media = data.getAll("image").map((image, index) => ({
    url: String(image).trim(), alt: String(data.getAll("alt")[index] ?? "").trim(),
  })).filter((image) => image.url || image.alt);
  const variants = data.getAll("sku").map((sku, index) => {
    const entry = (key: string) => String(data.getAll(key)[index] ?? "").trim();
    return {
      sku: String(sku).trim(), stock: /^\d+$/.test(entry("stock")) ? Number(entry("stock")) : -1, price: entry("price"),
      details: {
        size: entry("size"), purity: entry("purity"), weight: entry("weight"),
        metalCharge: entry("metalCharge") || undefined, makingCharge: entry("makingCharge") || undefined,
        stoneCharge: entry("stoneCharge") || undefined, tax: entry("tax") || undefined,
      },
    };
  });
  const product: StaffProduct = {
    slug, category: value(data, "category"), revision: Number(value(data, "revision")),
    status: value(data, "status"),
    details: { name: value(data, "name"), description: value(data, "description"), metal: value(data, "metal"), media },
    variants,
  };
  try {
    await fetchPalaceApi("/catalog/staff/products/" + encodeURIComponent(slug), {
      method: "PUT", body: JSON.stringify({ product, reason: value(data, "reason") }),
    }, true);
  } catch (error) {
    return errorState(error);
  }
  redirect("/staff/products/" + encodeURIComponent(slug) + "?saved=1");
}

export async function saveCollection(_: StaffFormState, data: FormData): Promise<StaffFormState> {
  const collection: Collection = {
    slug: value(data, "slug"), name: value(data, "name"), image: value(data, "image"),
    imageAlt: value(data, "imageAlt"), products: value(data, "products").split(/[,\n]/).map((item) => item.trim()).filter(Boolean),
  };
  try {
    await fetchPalaceApi("/catalog/staff/collections/" + encodeURIComponent(collection.slug), {
      method: "PUT", body: JSON.stringify(collection),
    }, true);
  } catch (error) {
    return errorState(error);
  }
  redirect("/staff/collections?edit=" + encodeURIComponent(collection.slug) + "&saved=1");
}
