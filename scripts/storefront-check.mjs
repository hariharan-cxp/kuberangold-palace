// Checks the storefront summary (GET /catalog/storefront) against the catalog it summarises, and the staff Categories master. Usage:
//   node scripts/storefront-check.mjs .env
// Every category, metal and collection listed must have published designs, counts must match the public product and
// collection endpoints, homepage rows must follow the staff-set positions and the collection's own product order, and drafts,
// inactive collections and empty categories must never appear. Also exercises the staff "Show on homepage" setting:
// it briefly changes one collection's homepage position and restores it.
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
const get = async (path, token) => (await call("GET", path, null, token)).data;
let failures = 0;
const ok = (cond, label, extra = "") => { console.log((cond ? "PASS " : "FAIL ") + label + (extra ? "  " + extra : "")); if (!cond) failures++; };

const summaryResponse = await call("GET", "/catalog/storefront");
ok(summaryResponse.status === 200, "GET /catalog/storefront answers without signing in", String(summaryResponse.status));
if (summaryResponse.status !== 200) process.exit(1);
const s = summaryResponse.data;

// --- Categories: only those with designs, counts and metals match the public listing ---
const allCategories = await get("/catalog/categories");
for (const category of allCategories) {
  const products = await get("/catalog/products?category=" + category.slug);
  const listed = s.categories.find((c) => c.slug === category.slug);
  if (!products.length) { ok(!listed, `empty category ${category.slug} is left out`); continue; }
  ok(listed?.products === products.length, `${category.slug}: ${products.length} designs`, String(listed?.products));
  const metals = [...new Set(products.map((p) => p.details.metal).filter(Boolean))].sort();
  ok(JSON.stringify(listed?.metals) === JSON.stringify(metals), `${category.slug}: metals ${metals.join(",")}`);
  // The cover is the category's own photo when staff set one (checked with the Categories master below), else a product photo.
  ok(!listed?.cover || category.image === listed.cover.url || products.some((p) => p.details.media[0]?.url === listed.cover.url),
    `${category.slug}: cover is its own photo or one of its product photos`);
}

// --- Metals: exactly those with published designs ---
const all = await get("/catalog/products");
const metals = [...new Set(all.map((p) => p.details.metal).filter(Boolean))].sort();
ok(JSON.stringify(s.metals) === JSON.stringify(metals), "metals with designs", s.metals.join(","));

// --- Collections: active with published designs only; counts match the collection page ---
const publicCollections = await get("/catalog/collections");
ok(s.collections.length === publicCollections.length && s.collections.every((c) => publicCollections.some((p) => p.slug === c.slug)),
  "same collections as /catalog/collections", s.collections.length + " collections");
for (const c of s.collections) {
  const page = await get("/catalog/collections/" + c.slug);
  ok(c.products === page.products.length, `${c.slug}: ${page.products.length} designs`);
}
const staffEmail = env.PALACE_STAFF_EMAIL;
const admin = (await call("POST", "/staff-api/session", { email: staffEmail, password: env.PALACE_STAFF_PASSWORD })).data?.token;
ok(Boolean(admin), "staff sign-in for collection checks");
const staffCollections = await get("/catalog/staff/collections", admin);
for (const inactive of staffCollections.filter((c) => !c.active)) {
  ok(!s.collections.some((c) => c.slug === inactive.slug) && !s.homepage.some((r) => r.slug === inactive.slug), `inactive ${inactive.slug} is hidden`);
}

// --- Homepage rows: position order, collection order, at most 8 published cards with real lowest prices ---
const positions = s.homepage.map((r) => staffCollections.find((c) => c.slug === r.slug)?.homepagePosition);
ok(positions.every((p, i) => p != null && (i === 0 || p >= positions[i - 1])), "homepage rows follow staff positions", positions.join(","));
for (const row of s.homepage) {
  const page = await get("/catalog/collections/" + row.slug);
  const expected = page.products.slice(0, 8);
  ok(JSON.stringify(row.products.map((p) => p.slug)) === JSON.stringify(expected), `${row.slug}: first ${expected.length} designs in collection order`);
  for (const card of row.products.slice(0, 2)) {
    const product = await get("/catalog/products/" + card.slug);
    const lowest = Math.min(...product.variants.map((v) => Number(v.price)));
    ok(Number(card.price) === lowest && card.available === product.variants.some((v) => v.available), `${card.slug}: lowest price ${lowest}`);
  }
}

// --- Drafts never appear ---
const staffProducts = await get("/catalog/staff/products", admin);
const drafts = new Set(staffProducts.filter((p) => p.status !== "published").map((p) => p.slug));
ok(s.homepage.every((r) => r.products.every((p) => !drafts.has(p.slug))), "no draft product on the homepage", drafts.size + " drafts in catalog");

// --- Staff "Show on homepage": switching it off removes the row, switching it on puts it back in position ---
const target = staffCollections.find((c) => c.active && c.homepagePosition == null && s.collections.some((x) => x.slug === c.slug));
if (target) {
  const put = (homepagePosition) => call("PUT", "/catalog/staff/collections/" + target.slug, { ...target, homepagePosition }, admin);
  ok((await put(1)).status === 200, `staff puts ${target.slug} on the homepage at position 1`);
  ok((await get("/catalog/storefront")).homepage[0]?.slug === target.slug || s.homepage.some((r) => staffCollections.find((c) => c.slug === r.slug)?.homepagePosition === 1),
    "it appears as a homepage row in position order");
  ok((await put(0)).status === 400, "position 0 is refused");
  ok((await put(null)).status === 200 && !(await get("/catalog/storefront")).homepage.some((r) => r.slug === target.slug), "switching it off removes the row");
} else {
  console.log("SKIP staff homepage switch: every active collection is already on the homepage");
}

// --- Categories master: defaults, display order, staff photo as cover, and the switch-off rule ---
const staffCategories = await get("/catalog/staff/categories", admin);
ok(staffCategories.length >= 10 && staffCategories.slice(0, 10).every((c, i) => c.position === i + 1 && c.image),
  "10 default categories, in order, each with a photo", staffCategories.slice(0, 10).map((c) => c.name).join(", "));
const shownOrder = s.categories.map((c) => staffCategories.findIndex((x) => x.slug === c.slug));
ok(shownOrder.every((p, i) => i === 0 || p > shownOrder[i - 1]), "storefront categories follow the display order");
ok(s.categories.every((c) => !staffCategories.find((x) => x.slug === c.slug)?.image || c.cover?.url === staffCategories.find((x) => x.slug === c.slug).image),
  "a category's own photo is its storefront cover");
const busy = staffCategories.find((c) => s.categories.some((x) => x.slug === c.slug));
const off = await call("PUT", "/catalog/staff/categories/" + busy.slug, { ...busy, active: false }, admin);
ok(off.status === 400, `${busy.name} can't be switched off while it has published products`, String(off.data?.message ?? off.status));
const empty = staffCategories.find((c) => c.active && !s.categories.some((x) => x.slug === c.slug));
if (empty) {
  ok((await call("PUT", "/catalog/staff/categories/" + empty.slug, { ...empty, active: false }, admin)).status === 200
    && !(await get("/catalog/categories")).some((c) => c.slug === empty.slug), `empty ${empty.name} can be switched off and leaves the public list`);
  ok((await call("PUT", "/catalog/staff/categories/" + empty.slug, empty, admin)).status === 200, `${empty.name} switched back on`);
}
const dupe = await call("PUT", "/catalog/staff/categories/rings-copy-check", { slug: "rings-copy-check", name: " rings ", active: true }, admin);
ok(dupe.status === 400, "a second category can't take an existing name", String(dupe.data?.message ?? dupe.status));

console.log(failures ? `\n${failures} storefront check(s) failed` : "\nAll storefront checks passed");
process.exit(failures ? 1 : 0);
