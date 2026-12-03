// Checks automatic SKUs (migration V25) and the product history (optional note). Usage: node scripts/sku-check.mjs .env
// Uses one synthetic draft product, "Automatic SKU check ring" (never published), created on the first run and reused after:
// new variants sent with a blank SKU get KGP-RNG-<product number>-<size>, a clashing size falls back to the variant's place,
// every size shares the product number, and saved SKUs stay as they were when a variant is added later.
import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(process.argv[2] ?? ".env", "utf8").split("\n").filter((l) => l.includes("="))
  .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const base = "http://127.0.0.1:8081";
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body && JSON.stringify(body) });
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, data };
};
let failures = 0;
const ok = (cond, label, extra = "") => { console.log((cond ? "PASS " : "FAIL ") + label + (extra ? "  " + extra : "")); if (!cond) failures++; };

const token = (await call("POST", "/staff-api/session", { email: env.PALACE_STAFF_EMAIL, password: env.PALACE_STAFF_PASSWORD })).data?.token;
ok(Boolean(token), "staff sign-in");
const slug = "automatic-sku-check-ring";
const variant = (size, sku = "") => ({ sku, stock: 0, price: "25000.00", details: { size, purity: "22K (916)", weight: "3.100" } });
const save = (product, reason) => call("PUT", "/catalog/staff/products/" + slug, { product, reason }, token);

let product = (await call("GET", "/catalog/staff/products/" + slug, null, token)).data;
if (!product?.slug) {
  const created = await save({ slug, category: "rings", revision: 0, status: "draft",
    details: { name: "Automatic SKU check ring", description: "Synthetic draft for the SKU check.", metal: "gold", media: [] },
    variants: [variant("12"), variant("14 / 2.5"), variant("12")] }, "Automatic SKU check");
  ok(created.status === 200, "draft created with three blank SKUs", String(created.data?.message ?? created.status));
  product = created.data;
}
const skus = product.variants.map((v) => v.sku);
const number = skus[0]?.match(/^KGP-RNG-(\d{4,})-/)?.[1];
ok(Boolean(number), "first SKU is KGP-RNG-<number>-<size>", skus[0]);
ok(skus[0] === `KGP-RNG-${number}-12`, "size 12 becomes -12", skus[0]);
ok(skus[1] === `KGP-RNG-${number}-14-2-5`, "a size with spaces and symbols is cleaned up", skus[1]);
ok(skus[2] === `KGP-RNG-${number}-03`, "a second size 12 uses its place in the list", skus[2]);

// Adding a size later keeps the saved SKUs and the product number.
if (product.variants.length === 3) {
  const added = await save({ ...product, variants: [...product.variants, variant("16")] }, "Automatic SKU check: add size 16");
  ok(added.status === 200, "a size added later saves", String(added.data?.message ?? added.status));
  product = added.data;
}
ok(JSON.stringify(product.variants.slice(0, 3).map((v) => v.sku)) === JSON.stringify(skus), "saved SKUs never change");
ok(product.variants[3]?.sku === `KGP-RNG-${number}-16`, "the new size shares the product number", product.variants[3]?.sku);

// A SKU given by hand is still accepted when well formed, and a badly formed one is refused.
const bad = await save({ ...product, variants: [...product.variants, variant("18", "bad sku")] }, "Automatic SKU check: bad SKU");
ok(bad.status === 400, "a badly formed SKU is refused", String(bad.data?.message ?? bad.status));

// The note for history is optional: a save without one is recorded as "Product edited", and the history keeps before and after.
const current = (await call("GET", "/catalog/staff/products/" + slug, null, token)).data;
const plain = await save({ ...current, variants: current.variants.map((v, i) => i === 0 ? { ...v, price: v.price === "25000.00" ? "25500.00" : "25000.00" } : v) }, "");
ok(plain.status === 200, "a save without a note is accepted", String(plain.data?.message ?? plain.status));
const history = (await call("GET", `/catalog/staff/products/${slug}/history`, null, token)).data;
ok(Array.isArray(history) && history[0]?.note === "Product edited" && history[0].previous?.variants[0].price !== history[0].resulting.variants[0].price,
  "the history records it as Product edited, with the price before and after");
ok(history.at(-1)?.previous === null, "the first entry is the product's creation", history.at(-1)?.note);
ok((await save({ ...plain.data, revision: plain.data.revision }, "x".repeat(251))).status === 400, "a note over 250 characters is refused");

console.log(failures ? `\n${failures} SKU check(s) failed` : "\nAll SKU checks passed");
process.exit(failures ? 1 : 0);
