// Exercises placing orders, stock reservation, idempotency, the last-item race and expiry against a local Palace API.
// Creates two synthetic customers (development OTP preview must be on) and puts the sample SKU's stock back.
// Expiry is simulated by moving reserved_until into the past in the local database container.
// Usage: node scripts/order-check.mjs .env
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const env = Object.fromEntries(readFileSync(process.argv[2] ?? ".env", "utf8").split("\n").filter((l) => l.includes("="))
  .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const API = "http://127.0.0.1:8081";
const call = async (method, path, body, token) => {
  const r = await fetch(API + path, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, data };
};
let failures = 0;
const ok = (cond, label, extra = "") => { console.log((cond ? "PASS " : "FAIL ") + label + (extra ? "  " + extra : "")); if (!cond) failures++; };
const sql = (q) => execFileSync("docker", ["exec", "kuberangold-palace-postgres-1", "sh", "-c", `psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc "${q}"`]).toString().trim();
const run = String(Date.now()).slice(-6);
const signIn = async (m) => {
  const c = await call("POST", "/customer-api/session/otp/request", { mobile: m });
  return (await call("POST", "/customer-api/session/otp/verify", { challengeId: c.data.challengeId, code: c.data.developmentOtp })).data?.token;
};
const staff = (await call("POST", "/staff-api/session", { email: env.PALACE_STAFF_EMAIL, password: env.PALACE_STAFF_PASSWORD })).data.token;
const slug = "palace-sample-gold-ring";
const product = (await call("GET", "/catalog/staff/products/" + slug, null, staff)).data;
const sku = product.variants[0].sku;
const stockNow = async () => (await call("GET", "/catalog/staff/products/" + slug, null, staff)).data.variants.find((v) => v.sku === sku).stock;
const original = await stockNow();
const setStock = async (target, reason) => {
  const current = await stockNow();
  if (current !== target) await call("POST", `/staff-api/stock/${encodeURIComponent(sku)}/adjustments`, { change: target - current, reason }, staff);
};
await setStock(1, "Order check: one unit left");

const shopper = async (n) => {
  const mobile = "9" + run + "0" + n + "8";
  const t = await signIn(mobile);
  const address = (await call("POST", "/customer-api/addresses", { fullName: "Order Test " + n, mobile, line1: "1 Test Street", line2: "Anna Nagar",
    landmark: "", city: "Chennai", state: "Tamil Nadu", pin: "600001", isDefault: true }, t)).data;
  await call("PUT", "/bag-api/bag/lines/" + encodeURIComponent(sku), { quantity: 1, add: true }, t);
  const quote = (await call("POST", "/customer-api/checkout/quotes", { addressId: address.id }, t)).data;
  return { t, address, quote };
};
const a = await shopper(1);
const b = await shopper(2);
ok(Boolean(a.quote?.id && b.quote?.id), "both customers have a quote for the last unit");

ok((await call("POST", "/customer-api/orders", { quoteId: b.quote.id }, a.t)).status === 404, "can't place an order from someone else's quote");
const placed = await call("POST", "/customer-api/orders", { quoteId: a.quote.id, billingSameAsShipping: true }, a.t);
const order = placed.data;
ok(placed.status === 201 && /^KP-ORD-\d{6,}$/.test(order.number) && order.status === "pending_payment", "order placed with a KP-ORD number", order?.number);
const minutes = (new Date(order.reservedUntil) - Date.now()) / 60000;
ok(minutes > 14 && minutes <= 15.1, "items reserved for 15 minutes", minutes.toFixed(1));
ok(await stockNow() === 0, "reserving took the last unit out of stock");
const again = await call("POST", "/customer-api/orders", { quoteId: a.quote.id, billingSameAsShipping: true }, a.t);
ok(again.status === 201 && again.data.number === order.number, "repeating the request returns the same order");
ok(Number(sql(`select count(*) from palace.customer_order where quote_id = '${a.quote.id}'`)) === 1, "only one order exists for the quote");

const race = await call("POST", "/customer-api/orders", { quoteId: b.quote.id }, b.t);
ok(race.status === 409, "the second customer can't reserve the last unit", race.data?.detail ?? JSON.stringify(race.data?.reasons));
ok((await call("GET", "/customer-api/orders/" + order.number, null, b.t)).status === 404, "another customer's order is 404");

const mine = await call("GET", "/customer-api/orders", null, a.t);
ok(mine.data.length === 1 && mine.data[0].number === order.number && mine.data[0].itemCount === 1, "My Orders lists the order");
const detail = (await call("GET", "/customer-api/orders/" + order.number, null, a.t)).data;
ok(detail.shippingAddress.pin === "600001" && detail.billingAddress.pin === "600001" && detail.lines[0].sku === sku, "order keeps address and line snapshots");

const history = (await call("GET", `/staff-api/stock/${encodeURIComponent(sku)}/movements`, null, staff)).data;
ok(history[0].kind === "reserve" && history[0].reference === order.number && history[0].change === -1, "stock history shows the reservation");

// Expiry
sql(`update palace.customer_order set reserved_until = now() - interval '1 minute' where number = '${order.number}'`);
const expired = (await call("GET", "/customer-api/orders/" + order.number, null, a.t)).data;
ok(expired.status === "expired" && expired.reservedUntil === null, "an order past its hold is expired");
ok(await stockNow() === 1, "expiry released the unit back to stock");
const afterExpiry = (await call("GET", `/staff-api/stock/${encodeURIComponent(sku)}/movements`, null, staff)).data;
ok(afterExpiry[0].kind === "release" && afterExpiry[0].reference === order.number, "stock history shows the release");
ok(expired.events.map((e) => e.type).join(",") === "placed,expired", "order history: placed, expired");
const expiredAgain = await call("POST", "/customer-api/orders", { quoteId: a.quote.id }, a.t);
ok(expiredAgain.data?.number === order.number && expiredAgain.data.status === "expired" && await stockNow() === 1, "repeating an expired order's request doesn't reserve again");

// Background job
const fresh = (await call("POST", "/customer-api/checkout/quotes", { addressId: b.address.id, previousQuoteId: b.quote.id }, b.t)).data;
const second = (await call("POST", "/customer-api/orders", { quoteId: fresh.id }, b.t)).data;
ok(second?.status === "pending_payment" && await stockNow() === 0, "the other customer can now reserve it");
sql(`update palace.customer_order set reserved_until = now() - interval '1 minute' where number = '${second.number}'`);
let released = false;
for (let i = 0; i < 45 && !released; i++) { await new Promise((r) => setTimeout(r, 1000)); released = sql(`select status from palace.customer_order where number = '${second.number}'`) === "expired"; }
ok(released && await stockNow() === 1, "the expiry job releases stock without anyone opening the order");

// Billing address and one open checkout per customer
const work = (await call("POST", "/customer-api/addresses", { fullName: "Billing Test", mobile: "9" + run + "018", line1: "9 Office Road", line2: "T Nagar",
  landmark: "", city: "Chennai", state: "Tamil Nadu", pin: "600017", isDefault: false }, a.t)).data;
const q1 = (await call("POST", "/customer-api/checkout/quotes", { addressId: a.address.id }, a.t)).data;
ok((await call("POST", "/customer-api/orders", { quoteId: q1.id, billingSameAsShipping: false, billingAddressId: b.address.id }, a.t)).status === 404,
  "billing address must be the customer's own");
const withBilling = (await call("POST", "/customer-api/orders", { quoteId: q1.id, billingSameAsShipping: false, billingAddressId: work.id }, a.t)).data;
ok(withBilling?.billingAddress?.pin === "600017" && withBilling.shippingAddress.pin === "600001", "separate billing address is kept");
const q2 = (await call("POST", "/customer-api/checkout/quotes", { addressId: a.address.id }, a.t));
ok(q2.status === 409, "a new quote can't include the unit the customer's own open order holds", q2.data?.detail);
await setStock(1, "Order check: second unit for replacement test");
const q3 = (await call("POST", "/customer-api/checkout/quotes", { addressId: a.address.id }, a.t)).data;
const replacement = (await call("POST", "/customer-api/orders", { quoteId: q3.id }, a.t)).data;
const replaced = (await call("GET", "/customer-api/orders/" + withBilling.number, null, a.t)).data;
ok(replacement?.status === "pending_payment" && replaced.status === "expired" && replaced.events.at(-1).type === "replaced",
  "a new order releases the customer's earlier unpaid order");
ok(await stockNow() === 1, "only the new order holds stock");

// Stale quote
await call("POST", `/staff-api/stock/${encodeURIComponent(sku)}/adjustments`, { change: 1, reason: "Order check: a unit for the stale quote test" }, staff);
const qStale = (await call("POST", "/customer-api/checkout/quotes", { addressId: b.address.id }, b.t)).data;
await call("DELETE", "/bag-api/bag/lines/" + encodeURIComponent(sku), null, b.t);
const stale = await call("POST", "/customer-api/orders", { quoteId: qStale.id }, b.t);
ok(stale.status === 409 && stale.data.stale === true && stale.data.reasons.length > 0, "an out-of-date quote returns 409 with reasons", stale.data?.reasons?.[0]);

// Clean up: expire the open order and restore stock.
sql(`update palace.customer_order set reserved_until = now() - interval '1 minute' where number = '${replacement.number}'`);
await call("GET", "/customer-api/orders/" + replacement.number, null, a.t);
await setStock(original, "Order check: restore sample stock");
ok(await stockNow() === original, "sample stock restored", String(original));
console.log(failures ? failures + " FAILED" : "ALL PASSED");
