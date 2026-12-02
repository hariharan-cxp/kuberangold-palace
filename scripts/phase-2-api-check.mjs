// Phase 2 review checks against a running local Palace API (http://127.0.0.1:8081).
// Requires PALACE_KUBERANGOLD_LOOKUP_MODE=fixture, PALACE_SYNTHETIC_DELIVERY_PINS_ENABLED=true,
// development OTP preview, the staff credentials in .env and the published synthetic sample ring.
// It briefly changes the sample ring's stock and price and the 600001 fee, then restores them.
// Usage from the repository root: node scripts/phase-2-api-check.mjs .env
import { readFileSync } from "node:fs";
const API = "http://127.0.0.1:8081";
const env = Object.fromEntries(readFileSync(process.argv[2], "utf8").replace(/^﻿/, "").split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
let failures = 0;
const ok = (cond, label, extra = "") => { console.log((cond ? "PASS " : "FAIL ") + label + (extra ? "  " + extra : "")); if (!cond) failures++; };
async function call(method, path, { token, guest, body, staff } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  if (staff) headers.Authorization = "Bearer " + staff;
  if (guest) headers["X-Palace-Bag"] = guest;
  const r = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  return { status: r.status, data: text ? JSON.parse(text) : null };
}
const run = String(Date.now()).slice(-6);
const mobile = (last, n = 0) => "9" + run + String(n).padStart(2, "0") + last;
async function signIn(m) {
  const c = await call("POST", "/customer-api/session/otp/request", { body: { mobile: m } });
  const v = await call("POST", "/customer-api/session/otp/verify", { body: { challengeId: c.data.challengeId, code: c.data.developmentOtp } });
  return v.data?.token;
}
const account = async (t) => (await call("GET", "/customer-api/account", { token: t })).data;

// 1. Linking
const t1 = await signIn(mobile(1)); ok((await account(t1)).link.status === "linked", "ending 1 links to an active KuberanGold customer");
ok((await account(t1)).link.walletPaymentsAvailable === false, "wallet stays hidden while PALACE_WALLET_PAYMENTS_ENABLED is off");
const t2 = await signIn(mobile(2)); ok((await account(t2)).link.status === "ineligible", "ending 2 (inactive) is ineligible");
const t3 = await signIn(mobile(3)); ok(Boolean(t3), "ending 3: sign-in succeeds while lookup is unavailable");
ok((await account(t3)).link.status === "retry_pending", "ending 3 is retry_pending");
const t5 = await signIn(mobile(5)); ok((await account(t5)).link.status === "no_match", "ending 5 is no_match");
const t4a = await signIn(mobile(4, 1)); const t4b = await signIn(mobile(4, 2));
const s4a = (await account(t4a)).link.status, s4b = (await account(t4b)).link.status;
ok((s4a === "linked" || s4a === "conflict") && s4b === "conflict", "second customer with the shared KuberanGold ID is a conflict", s4a + "/" + s4b);
const again = await signIn(mobile(1, 1)).then(async (t) => { await new Promise((r) => setTimeout(r, 61000)); return signIn(mobile(1, 1)); }); const a1 = await account(again);
ok(a1.link.status === "linked" && a1.mobile.endsWith(mobile(1, 1).slice(1)), "repeat sign-in keeps the same Palace account and link");

// 2. Addresses and isolation
const addr = { fullName: "Test Shopper", mobile: mobile(1), line1: "12 Sample Street", line2: "Anna Nagar", landmark: "", city: "Chennai", state: "Tamil Nadu", pin: "600001", isDefault: false };
const created = await call("POST", "/customer-api/addresses", { token: t1, body: addr });
ok(created.status === 201 && created.data.isDefault, "first address is created as default");
const bad = await call("POST", "/customer-api/addresses", { token: t1, body: { ...addr, pin: "012345" } });
ok(bad.status === 400 && /PIN/.test(bad.data.detail), "invalid PIN code is rejected", bad.data?.detail);
const steal = await call("PUT", "/customer-api/addresses/" + created.data.id, { token: t5, body: addr });
ok(steal.status === 404, "another customer cannot edit the address (404)");
ok((await call("GET", "/customer-api/addresses", { token: t5 })).data.length === 0, "another customer sees no addresses");
const blocked = await call("POST", "/customer-api/addresses", { token: t1, body: { ...addr, pin: "110001", line1: "Blocked PIN house" } });

// 3. Delivery checks
const d = async (p) => (await call("GET", "/catalog/delivery/" + p));
ok((await d("560001")).data.fee === "0.00", "560001 serviceable, free");
ok((await d("600001")).data.fee === "150.00", "600001 serviceable, ₹150");
ok((await d("110001")).data.serviceable === false, "110001 inactive is not serviceable");
ok((await d("999999")).data.serviceable === false, "unlisted PIN is not serviceable (no * rule)");
ok((await d("12ab56")).status === 400, "malformed PIN is 400");

// 4. Staff session and catalog setup
const staff = (await call("POST", "/staff-api/session", { body: { email: env.PALACE_STAFF_EMAIL, password: env.PALACE_STAFF_PASSWORD } })).data.token;
ok(Boolean(staff), "staff signs in");
const slug = "palace-sample-gold-ring";
const product = (await call("GET", "/catalog/staff/products/" + slug, { staff })).data;
const original = structuredClone(product);
const saveProduct = async (mutate, reason) => {
  const p = (await call("GET", "/catalog/staff/products/" + slug, { staff })).data; mutate(p);
  return call("PUT", "/catalog/staff/products/" + slug, { staff, body: { product: p, reason } });
};
// Stock changes only through adjustments with a reason; setStock moves a SKU to an exact count.
const setStock = async (sku, target, reason) => {
  const current = (await call("GET", "/catalog/staff/products/" + slug, { staff })).data.variants.find((v) => v.sku === sku).stock;
  if (current !== target) await call("POST", "/staff-api/stock/" + encodeURIComponent(sku) + "/adjustments", { staff, body: { change: target - current, reason } });
};
await setStock(product.variants[1].sku, 3, "Phase 2 review: stock for bag tests");

// 5. Wishlist
ok((await call("PUT", "/customer-api/wishlist/" + slug, { token: t1 })).status === 204, "wishlist add");
ok((await call("PUT", "/customer-api/wishlist/no-such-design", { token: t1 })).status === 404, "unpublished/unknown design cannot be wishlisted");
ok((await call("GET", "/customer-api/wishlist/slugs", { token: t5 })).data.length === 0, "another customer's wishlist is empty");
ok((await account(t1)).counts.wishlist === 1, "wishlist count is 1");

// 6. Bags: guest add, merge rule, isolation
const [sku12, sku14] = ["PAL-SAMPLE-RING-12", "PAL-SAMPLE-RING-14"];
let g = await call("PUT", "/bag-api/bag/lines/" + sku12, { body: { quantity: 2, add: true } });
const guest = g.data.guestToken; ok(/^[0-9a-f]{64}$/.test(guest || ""), "guest bag created with a token");
g = await call("PUT", "/bag-api/bag/lines/" + sku14, { guest, body: { quantity: 1, add: true } });
ok(g.data.count === 3 && !g.data.guestToken, "guest bag holds 3 items");
await call("PUT", "/bag-api/bag/lines/" + sku12, { token: t1, body: { quantity: 1, add: false } });
const merged = await call("POST", "/bag-api/bag/merge", { token: t1, guest });
const q = Object.fromEntries(merged.data.lines.map((l) => [l.sku, l.quantity]));
ok(q[sku12] === 2 && q[sku14] === 1, "merge keeps the larger quantity per SKU and adds new SKUs", JSON.stringify(q));
ok((await call("GET", "/bag-api/bag", { guest })).data.count === 0, "guest bag is gone after merge");
ok((await call("GET", "/bag-api/bag", { token: t5 })).data.count === 0, "another customer sees an empty bag");
ok((await call("GET", "/bag-api/bag", { token: "x".repeat(10), guest })).data.count === 0, "invalid session falls back to the (empty) guest bag");
ok((await call("PUT", "/bag-api/bag/lines/" + sku12, { token: t1, body: { quantity: 9, add: false } })).status === 400, "quantity above the line limit is rejected");
ok((await call("DELETE", "/customer-api/session", { token: t5 })).status === 204, "sign-out");
ok((await call("GET", "/customer-api/account", { token: t5 })).status === 401, "signed-out session cannot read the account");

// 7. Checkout quotes
const quote = await call("POST", "/customer-api/checkout/quotes", { token: t1, body: { addressId: created.data.id } });
ok(quote.status === 201 && quote.data.itemTotal === "74000.00" && quote.data.deliveryFee === "150.00" && quote.data.amountPayable === "74150.00",
  "quote: 2×24000 + 26000 + ₹150", quote.data.amountPayable);
ok((await call("GET", "/customer-api/checkout/quotes/" + quote.data.id, { token: t1 })).status === 200, "fresh quote is valid");
ok((await call("GET", "/customer-api/checkout/quotes/" + quote.data.id, { token: again === t1 ? t2 : t2 })).status === 404, "another customer cannot read the quote");
const blockedQuote = await call("POST", "/customer-api/checkout/quotes", { token: t1, body: { addressId: blocked.data.id } });
ok(blockedQuote.status === 409 && /deliver/.test(blockedQuote.data.detail), "unsupported PIN blocks the quote", blockedQuote.data.detail);

const fee = (await call("GET", "/shipping/staff/pins?query=600001", { staff })).data[0];
await call("PUT", "/shipping/staff/pins/600001", { staff, body: { fee: "200", active: true, reason: "Phase 2 review: fee change", version: fee.version } });
let stale = await call("GET", "/customer-api/checkout/quotes/" + quote.data.id, { token: t1 });
ok(stale.status === 409 && stale.data.stale, "fee change makes the quote stale");
let fresh = await call("POST", "/customer-api/checkout/quotes", { token: t1, body: { addressId: created.data.id, previousQuoteId: quote.data.id } });
ok(fresh.data.amountPayable === "74200.00" && fresh.data.changes.some((c) => /Delivery fee/.test(c)), "new quote explains the fee change", JSON.stringify(fresh.data.changes));
ok((await call("PUT", "/shipping/staff/pins/600001", { staff, body: { fee: "150", active: true, reason: "x", version: fee.version } })).status === 409, "stale staff edit is rejected (409)");
const events = (await call("GET", "/shipping/staff/pins/600001/events", { staff })).data;
ok(events[0].eventType === "fee_changed" && events[0].previousFee === "150.00" && events[0].staffEmail, "fee change recorded in history with actor");
await call("PUT", "/shipping/staff/pins/600001", { staff, body: { fee: "150", active: true, reason: "Phase 2 review: restore fee", version: fee.version + 1 } });

const changed = await saveProduct((p) => { p.variants[0].price = "24500.00"; if (p.variants[0].details.metalCharge) p.variants[0].details.metalCharge = (Number(p.variants[0].details.metalCharge) + 500).toFixed(2); }, "Phase 2 review: price change");
ok(changed.status === 200, "staff changes the SKU price", changed.data?.detail);
stale = await call("GET", "/customer-api/checkout/quotes/" + fresh.data.id, { token: t1 });
ok(stale.status === 409, "price change makes the quote stale");
const bagView = (await call("GET", "/bag-api/bag", { token: t1 })).data;
ok(bagView.lines.find((l) => l.sku === sku12).status === "price_changed", "bag shows the price change");
fresh = await call("POST", "/customer-api/checkout/quotes", { token: t1, body: { addressId: created.data.id, previousQuoteId: fresh.data.id } });
ok(fresh.data.changes.some((c) => /price updated from ₹24,000 to ₹24,500/.test(c)), "new quote explains the price change", JSON.stringify(fresh.data.changes));

await setStock(product.variants[1].sku, 0, "Phase 2 review: stock change");
stale = await call("GET", "/customer-api/checkout/quotes/" + fresh.data.id, { token: t1 });
ok(stale.status === 409 && /out of stock/.test(stale.data.reasons[0]), "stock change makes the quote stale", stale.data.reasons[0]);
const noStock = await call("POST", "/customer-api/checkout/quotes", { token: t1, body: { addressId: created.data.id } });
ok(noStock.status === 409, "an out-of-stock line blocks a new quote");
ok((await call("GET", "/bag-api/bag", { token: t1 })).data.checkoutReady === false, "bag reports checkout not ready");

// Restore the sample product's price and stock.
await saveProduct((p) => { p.variants.forEach((v, i) => { v.price = original.variants[i].price; v.details = original.variants[i].details; }); }, "Phase 2 review: restore sample");
for (const v of original.variants) await setStock(v.sku, v.stock, "Phase 2 review: restore sample stock");
const staffList = (await call("GET", "/staff-api/customers?status=conflict", { staff })).data;
ok(staffList.length >= 1 && staffList[0].mobile.includes("•"), "staff customer view lists conflicts with masked mobiles");
ok((await call("GET", "/staff-api/customers", { token: t1 })).status === 401, "a customer session cannot use the staff view");
console.log(failures ? failures + " FAILED" : "ALL PASSED");
