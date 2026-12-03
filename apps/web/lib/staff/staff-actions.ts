"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { fetchPalaceApi, PalaceApiError, staffSessionCookie } from "@/lib/api/palace-api";
import type { Category, Collection, StaffProduct } from "@/lib/catalog/types";
import { slugify, uniqueSlug } from "@/lib/staff/slug";

export type StaffFormState = { error?: string; saved?: string };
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

/**
 * The slug to save under: an existing item keeps its own (links to it never change); a new one gets one made from its name,
 * with -2, -3 … added when that slug is already used.
 */
async function slugFor(data: FormData, list: string, fallback: string) {
  if (value(data, "isNew") !== "true") return value(data, "slug");
  const existing = await fetchPalaceApi<{ slug: string }[]>(list, undefined, true);
  return uniqueSlug(slugify(value(data, "name"), fallback), existing.map((item) => item.slug));
}

export async function saveProduct(previous: StaffFormState, data: FormData): Promise<StaffFormState> {
  let slug: string;
  try {
    slug = await slugFor(data, "/catalog/staff/products", "product");
  } catch (error) {
    return errorState(error);
  }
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
    lowStockAt: /^\d{1,3}$/.test(value(data, "lowStockAt")) ? Number(value(data, "lowStockAt")) : undefined,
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
  let slug: string;
  try {
    slug = await slugFor(data, "/catalog/staff/collections", "collection");
  } catch (error) {
    return errorState(error);
  }
  const collection: Collection = {
    slug, name: value(data, "name"), image: value(data, "image"), active: value(data, "active") !== "false",
    imageAlt: value(data, "imageAlt"), products: value(data, "products").split(/[,\n]/).map((item) => item.trim()).filter(Boolean),
    // Shown on the homepage only when ticked; the API checks the position is 1 to 99.
    homepagePosition: data.get("onHomepage") ? Number(value(data, "homepagePosition")) : null,
  };
  const isNew = value(data, "isNew") === "true";
  try {
    await fetchPalaceApi("/catalog/staff/collections/" + encodeURIComponent(collection.slug), {
      method: "PUT", body: JSON.stringify(collection),
    }, true);
  } catch (error) {
    return errorState(error);
  }
  redirect(`/staff/collections/${encodeURIComponent(collection.slug)}?saved=${isNew ? "added" : "updated"}`);
}

/** Create or edit a category in the Categories master. New categories get a slug made from the name. */
export async function saveCategory(_: StaffFormState, data: FormData): Promise<StaffFormState> {
  const isNew = value(data, "isNew") === "true";
  let slug: string;
  try {
    slug = await slugFor(data, "/catalog/staff/categories", "category");
  } catch (error) {
    return errorState(error);
  }
  const position = value(data, "position");
  const category: Category = {
    slug, name: value(data, "name"), image: value(data, "image") || null, imageAlt: value(data, "imageAlt") || null,
    position: position ? Number(position) : null, active: value(data, "active") !== "false",
  };
  try {
    await fetchPalaceApi("/catalog/staff/categories/" + encodeURIComponent(slug), { method: "PUT", body: JSON.stringify(category) }, true);
  } catch (error) {
    return errorState(error);
  }
  redirect(`/staff/categories?saved=${isNew ? "added" : "updated"}`);
}

/** A category's Active switch. The API refuses to switch off a category that still has published products. */
export async function staffSetCategoryActive(_: StaffFormState, data: FormData): Promise<StaffFormState> {
  const slug = value(data, "slug");
  const active = value(data, "active") === "true";
  try {
    const category = (await fetchPalaceApi<Category[]>("/catalog/staff/categories", undefined, true)).find((c) => c.slug === slug);
    if (!category) return { error: "This category no longer exists." };
    await fetchPalaceApi("/catalog/staff/categories/" + encodeURIComponent(slug), { method: "PUT", body: JSON.stringify({ ...category, active }) }, true);
  } catch (error) {
    return errorState(error);
  }
  refresh();
  return { saved: `${value(data, "name") || slug} ${active ? "activated" : "deactivated"}.` };
}

/** A collection's Active switch: an inactive collection is hidden from the storefront but kept with its products. */
export async function staffSetCollectionActive(_: StaffFormState, data: FormData): Promise<StaffFormState> {
  const slug = value(data, "slug");
  const active = value(data, "active") === "true";
  try {
    const collection = (await fetchPalaceApi<Collection[]>("/catalog/staff/collections", undefined, true)).find((c) => c.slug === slug);
    if (!collection) return { error: "That collection no longer exists." };
    await fetchPalaceApi("/catalog/staff/collections/" + encodeURIComponent(slug), { method: "PUT", body: JSON.stringify({ ...collection, active }) }, true);
  } catch (error) {
    return errorState(error);
  }
  refresh();
  return { saved: `${value(data, "name") || slug} ${active ? "activated" : "deactivated"}.` };
}

const statusWords: Record<string, string> = { published: "published", draft: "moved to draft", archived: "archived" };

async function setProductStatus(slug: string, status: string) {
  const product = await fetchPalaceApi<StaffProduct>("/catalog/staff/products/" + encodeURIComponent(slug), undefined, true);
  if (product.status === status) return;
  await fetchPalaceApi("/catalog/staff/products/" + encodeURIComponent(slug), {
    method: "PUT", body: JSON.stringify({ product: { ...product, status }, reason: `Status changed to ${status} from the product list` }),
  }, true);
}

/** Publish, move to draft or archive one product. Publishing still runs every catalog check (price, photos, stock). */
export async function staffSetProductStatus(_: StaffFormState, data: FormData): Promise<StaffFormState> {
  const slug = value(data, "slug"), status = value(data, "status");
  if (!statusWords[status]) return { error: "Choose a status." };
  try {
    await setProductStatus(slug, status);
  } catch (error) {
    return errorState(error);
  }
  refresh();
  return { saved: `${value(data, "name") || slug} ${statusWords[status]}.` };
}

/** The same change for every selected product. Products that fail a check are left as they were and named in the message. */
export async function staffBulkProductStatus(_: StaffFormState, data: FormData): Promise<StaffFormState> {
  const status = value(data, "bulk");
  const slugs = data.getAll("product").map(String);
  if (!statusWords[status] || slugs.length === 0) return { error: "Select products and an action." };
  const failed: string[] = [];
  for (const slug of slugs) {
    try {
      await setProductStatus(slug, status);
    } catch (error) {
      failed.push(`${slug}: ${error instanceof PalaceApiError ? error.message : "not saved"}`);
    }
  }
  refresh();
  const done = slugs.length - failed.length;
  if (failed.length) return { error: `${done} of ${slugs.length} ${statusWords[status]}. Not changed: ${failed.join("; ")}` };
  return { saved: `${done} product${done === 1 ? "" : "s"} ${statusWords[status]}.` };
}
