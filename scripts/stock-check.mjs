// Exercises vendors, stock receipts, adjustments and permissions against a local Palace API. Creates synthetic
// vendors and staff (example.test) and puts the sample SKU's stock back where it was. Usage: node scripts/stock-check.mjs .env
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
const signIn = async (email, password) => (await call("POST", "/staff-api/session", { email, password })).data?.token;
const run = String(Date.now()).slice(-6);
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const admin = await signIn(env.PALACE_STAFF_EMAIL, env.PALACE_STAFF_PASSWORD);
const roles = (await call("GET", "/staff-api/roles", null, admin)).data;
const staffWith = async (roleName) => {
  const email = `${roleName.split(/\W/)[0].toLowerCase()}${run}@example.test`, temp = "Temporary-pass-" + run, own = "Own-password-" + run;
  await call("POST", "/staff-api/team", { email, fullName: "Test " + roleName, roleId: roles.find((r) => r.name === roleName).id, temporaryPassword: temp }, admin);
  const t = await signIn(email, temp);
  await call("PUT", "/staff-api/session/password", { currentPassword: temp, newPassword: own }, t);
  return t;
};
const inventory = await staffWith("Inventory & vendors");
const catalog = await staffWith("Catalog manager");
const support = await staffWith("Customer support");

// Vendors
ok((await call("POST", "/staff-api/vendors", { name: "Bad GST " + run, gstin: "12345" }, inventory)).status === 400, "malformed GSTIN refused");
const gstin = "33" + "ABCDE" + run.slice(0, 4) + "F1Z" + (Number(run.slice(-1)) % 10);
const created = await call("POST", "/staff-api/vendors", { name: "Test Bullion " + run, gstin: gstin.toLowerCase(), contactPerson: "R. Test",
  phone: "9876543210", email: "ACCOUNTS@EXAMPLE.TEST", city: "Chennai" }, inventory);
const vendor = created.data;
ok(created.status === 200 && /^KP-VEN-\d{4,}$/.test(vendor.reference) && vendor.gstin === gstin && vendor.email === "accounts@example.test",
  "vendor created with a KP-VEN number, GSTIN and email normalised", vendor?.reference);
ok((await call("POST", "/staff-api/vendors", { name: "test bullion " + run }, inventory)).status === 409, "duplicate vendor name refused");
ok((await call("PUT", "/staff-api/vendors/" + vendor.reference, { ...vendor, version: vendor.version + 5, city: "Madurai" }, inventory)).status === 409,
  "stale vendor edit refused");
const edited = await call("PUT", "/staff-api/vendors/" + vendor.reference, { ...vendor, city: "Madurai" }, inventory);
ok(edited.status === 200 && edited.data.city === "Madurai", "vendor edited");
ok((await call("POST", "/staff-api/vendors", { name: "Nope " + run }, catalog)).status === 403, "Catalog manager can't add vendors");
ok((await call("GET", "/staff-api/vendors", null, support)).status === 403, "Customer support can't see vendors");

// Stock levels and a receipt
const levels = (await call("GET", "/staff-api/stock", null, catalog)).data;
ok(Array.isArray(levels) && levels.length > 0, "Catalog manager can see stock levels");
const sku = levels[0].sku, before = levels[0].stock;
ok((await call("GET", "/staff-api/stock", null, support)).status === 403, "Customer support can't see stock");
const receipt = { vendorReference: vendor.reference, supplierReference: "INV-" + run, receivedOn: today, lines: [{ sku, quantity: 4, unitCost: "41250.50" }] };
ok((await call("POST", "/staff-api/stock-receipts", receipt, catalog)).status === 403, "Catalog manager can't record receipts");
ok((await call("POST", "/staff-api/stock-receipts", { ...receipt, lines: [{ sku, quantity: 0 }] }, inventory)).status === 400, "zero quantity refused");
ok((await call("POST", "/staff-api/stock-receipts", { ...receipt, receivedOn: "2999-01-01" }, inventory)).status === 400, "future date refused");
ok((await call("POST", "/staff-api/stock-receipts", { ...receipt, lines: [{ sku, quantity: 1 }, { sku, quantity: 1 }] }, inventory)).status === 400, "repeated SKU refused");
const saved = await call("POST", "/staff-api/stock-receipts", receipt, inventory);
ok(saved.status === 200 && /^KP-GRN-\d{6,}$/.test(saved.data.reference) && saved.data.totalCost === "165002.00", "receipt saved with a KP-GRN number and total cost", saved.data?.reference);
ok((await call("POST", "/staff-api/stock-receipts", receipt, inventory)).status === 409, "same vendor invoice can't be recorded twice");
let now = (await call("GET", "/staff-api/stock?query=" + encodeURIComponent(sku), null, admin)).data.find((l) => l.sku === sku).stock;
ok(now === before + 4, "receipt added 4 to stock", `${before} → ${now}`);
const history = (await call("GET", `/staff-api/stock/${encodeURIComponent(sku)}/movements`, null, catalog)).data;
ok(history[0].kind === "receipt" && history[0].reference === saved.data.reference && history[0].stockAfter === now, "stock history shows the receipt");

// Cost visibility
const accounts = await staffWith("Accounts");
ok((await call("GET", "/staff-api/stock-receipts/" + saved.data.reference, null, accounts)).status === 403, "Accounts can't open receipts without stock or vendor access");

// Adjustments
ok((await call("POST", `/staff-api/stock/${encodeURIComponent(sku)}/adjustments`, { change: -1 }, catalog)).status === 400, "adjustment needs a reason");
ok((await call("POST", `/staff-api/stock/${encodeURIComponent(sku)}/adjustments`, { change: -(now + 1), reason: "Too many" }, catalog)).status === 409,
  "stock can't go below zero");
const adj = await call("POST", `/staff-api/stock/${encodeURIComponent(sku)}/adjustments`, { change: -4, reason: "Stock check: undo test receipt" }, catalog);
ok(adj.status === 200 && adj.data.stockAfter === before && adj.data.kind === "adjustment", "adjustment with a reason restores stock");
ok((await call("POST", `/staff-api/stock/${encodeURIComponent(sku)}/adjustments`, { change: 1, reason: "Nope" }, support)).status === 403,
  "Customer support can't adjust stock");

// Product save no longer changes stock
const product = (await call("GET", "/catalog/staff/products/" + levels[0].productSlug, null, catalog)).data;
product.variants.find((v) => v.sku === sku).stock = 999;
const put = await call("PUT", "/catalog/staff/products/" + product.slug, { product, reason: "Stock check: try editing stock directly" }, catalog);
ok(put.status === 200 && put.data.variants.find((v) => v.sku === sku).stock === before, "saving a product doesn't change stock");

// Deactivated vendor can't be chosen
await call("PUT", `/staff-api/vendors/${vendor.reference}/active`, { active: false }, inventory);
ok((await call("POST", "/staff-api/stock-receipts", { ...receipt, supplierReference: "INV2-" + run }, inventory)).status === 400, "deactivated vendor can't receive stock");
const forReceiver = (await call("GET", "/staff-api/vendors", null, inventory)).data;
ok(forReceiver.some((v) => v.reference === vendor.reference && !v.active), "inactive vendor still listed for vendor managers");
console.log(failures ? failures + " FAILED" : "ALL PASSED");
