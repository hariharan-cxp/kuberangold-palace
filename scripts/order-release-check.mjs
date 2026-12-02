// Exercises My Orders, order details, Staff → Orders and Release for packing with synthetic data (example.test staff).
// Usage: node scripts/order-release-check.mjs .env   (needs PALACE_TEST_GATEWAY_ENABLED=true)
import { readFileSync } from "node:fs";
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
const run = String(Date.now()).slice(-6);
const signInStaff = async (email, password) => (await call("POST", "/staff-api/session", { email, password })).data?.token;
const admin = await signInStaff(env.PALACE_STAFF_EMAIL, env.PALACE_STAFF_PASSWORD);
const roles = (await call("GET", "/staff-api/roles", null, admin)).data;
const staffWith = async (roleName, prefix) => {
  const email = `${prefix}${run}@example.test`, temp = "Temporary-pass-" + run;
  await call("POST", "/staff-api/team", { email, fullName: "Test " + roleName, roleId: roles.find((r) => r.name === roleName).id, temporaryPassword: temp }, admin);
  const t = await signInStaff(email, temp); await call("PUT", "/staff-api/session/password", { currentPassword: temp, newPassword: "Own-password-" + run }, t); return t;
};
const support = await staffWith("Customer support", "osupp");
const accounts = await staffWith("Accounts", "oacct");
const catalog = await staffWith("Catalog manager", "ocat");

const sku = "PAL-SAMPLE-RING-12";
const stockNow = async () => (await call("GET", "/staff-api/stock?query=" + sku, null, admin)).data.find((l) => l.sku === sku).stock;
const original = await stockNow();
if (original < 3) await call("POST", `/staff-api/stock/${sku}/adjustments`, { change: 3 - original, reason: "Order release check: units for tests" }, admin);

const mobile = "9" + run + "077";
const c = await call("POST", "/customer-api/session/otp/request", { mobile });
const t = (await call("POST", "/customer-api/session/otp/verify", { challengeId: c.data.challengeId, code: c.data.developmentOtp })).data.token;
ok((await call("GET", "/customer-api/orders", null, t)).data.length === 0, "a new customer has no orders");
const address = (await call("POST", "/customer-api/addresses", { fullName: "Release Test", mobile, line1: "5 Test Lane", line2: "Anna Nagar",
  landmark: "", city: "Chennai", state: "Tamil Nadu", pin: "600001", isDefault: true }, t)).data;
const newOrder = async () => {
  await call("PUT", "/bag-api/bag/lines/" + sku, { quantity: 1, add: false }, t);
  const q = (await call("POST", "/customer-api/checkout/quotes", { addressId: address.id }, t)).data;
  return (await call("POST", "/customer-api/orders", { quoteId: q.id }, t)).data;
};
const payByCard = async (number) => {
  const p = await call("POST", `/customer-api/orders/${number}/payments`, { method: "card", idempotencyKey: crypto.randomUUID(),
    card: { number: "4111111111111111", name: "Release Test", expiryMonth: 12, expiryYear: new Date().getFullYear() + 2, cvv: "123" } }, t);
  return call("POST", `/payments-api/test-gateway/payments/${p.data.payment.reference}/simulate`, { outcome: "success" }, t);
};
const unpaid = await newOrder();
const paid = await newOrder();
await payByCard(paid.number);

const list = (await call("GET", "/customer-api/orders", null, t)).data;
ok(list.length === 2 && list[0].number === paid.number, "My Orders lists newest first");
ok(list[0].names[0].includes("Classic Gold Band") && list[0].images.length > 0 && list[0].releasedAt === null, "each card has item names and photos");
ok(list.find((o) => o.number === unpaid.number).status === "expired", "starting a new checkout closed the earlier order", list.find((o) => o.number === unpaid.number).status);

// Staff Orders
ok((await call("GET", "/staff-api/orders", null, catalog)).status === 403, "Catalog manager can't open Orders");
const ready = (await call("GET", "/staff-api/orders?stage=ready&query=" + paid.number, null, support)).data;
ok(ready.length === 1 && ready[0].customerMobile.startsWith("••••••") && ready[0].paymentMethod === "card", "Customer support sees the paid order as ready to release");
ok((await call("GET", "/staff-api/orders?stage=closed&query=" + unpaid.number, null, support)).data.length === 1, "closed orders filter");
ok((await call("GET", "/staff-api/orders?query=" + sku, null, support)).data.some((o) => o.number === paid.number), "search by SKU");
const summary = (await call("GET", "/staff-api/orders/summary", null, support)).data;
ok(summary.ready >= 1, "overview count of orders ready to release", String(summary.ready));
const detail = (await call("GET", "/staff-api/orders/" + paid.number, null, support)).data;
ok(detail.payments.length === 1 && detail.payments[0].status === "succeeded" && detail.payments[0].instrument.includes("1111"), "detail shows the payment history");
ok(detail.stock.some((m) => m.kind === "reserve" && m.change === -1), "detail shows the stock movements");
ok(detail.history.some((h) => h.type === "placed" && h.actor === "customer"), "detail shows each event with who did it");
ok(detail.release === null, "not released yet");

ok((await call("POST", `/staff-api/orders/${paid.number}/release`, { note: "x" }, support)).status === 403, "Customer support can't release (no orders.release)");
ok((await call("POST", `/staff-api/orders/${unpaid.number}/release`, {}, accounts)).status === 409, "an unpaid order can't be released");
const released = await call("POST", `/staff-api/orders/${paid.number}/release`, { note: "Gift wrap requested" }, accounts);
ok(released.status === 200 && released.data.release.by.startsWith("oacct") && released.data.release.note === "Gift wrap requested", "Accounts releases it for packing with a note");
ok(released.data.history.at(-1).type === "released_for_packing" && released.data.history.at(-1).actor.startsWith("oacct"), "release is in the history");
ok((await call("POST", `/staff-api/orders/${paid.number}/release`, {}, admin)).status === 409, "it can be released only once");
ok((await call("GET", "/staff-api/orders?stage=released&query=" + paid.number, null, support)).data.length === 1, "it moves to Released");

// Customer view of the release
const mine = (await call("GET", "/customer-api/orders/" + paid.number, null, t)).data;
ok(mine.releasedAt && mine.events.at(-1).type === "released_for_packing", "customer's order shows it is being packed");
ok(!JSON.stringify(mine).includes("Gift wrap requested") && !JSON.stringify(mine).includes("@example.test"), "staff notes and emails aren't shown to the customer");

const after = await stockNow();
await call("POST", `/staff-api/stock/${sku}/adjustments`, { change: original - after, reason: "Order release check: restore sample stock after paid test order" }, admin);
ok(await stockNow() === original, "sample stock restored", String(original));
console.log(failures ? failures + " FAILED" : "ALL PASSED");
