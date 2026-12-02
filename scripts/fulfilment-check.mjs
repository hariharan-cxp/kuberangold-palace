// Phase 4 steps 1–2: Home / Work addresses, seller details, new permissions, packing, dispatch, delivery and invoices.
// Synthetic data only. Usage: node scripts/fulfilment-check.mjs .env
import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(process.argv[2] ?? ".env", "utf8").split("\n").filter((l) => l.includes("="))
  .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const API = "http://127.0.0.1:8081";
export const call = async (method, path, body, token) => {
  const r = await fetch(API + path, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, data };
};
let failures = 0;
const ok = (cond, label, extra = "") => { console.log((cond ? "PASS " : "FAIL ") + label + (extra ? "  " + extra : "")); if (!cond) failures++; };
const run = String(Date.now()).slice(-6);
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const plusDays = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const signInStaff = async (email, password) => (await call("POST", "/staff-api/session", { email, password })).data?.token;
const admin = await signInStaff(env.PALACE_STAFF_EMAIL, env.PALACE_STAFF_PASSWORD);
const roles = (await call("GET", "/staff-api/roles", null, admin)).data;
const staffWith = async (roleName, prefix) => {
  const email = `${prefix}${run}@example.test`, temp = "Temporary-pass-" + run;
  await call("POST", "/staff-api/team", { email, fullName: "Test " + roleName, roleId: roles.find((r) => r.name === roleName).id, temporaryPassword: temp }, admin);
  const t = await signInStaff(email, temp); await call("PUT", "/staff-api/session/password", { currentPassword: temp, newPassword: "Own-password-" + run }, t); return t;
};

// Step 1: permissions, seller details, address type
const role = (name) => roles.find((r) => r.name === name).permissions;
ok(role("Store / fulfilment").includes("orders.fulfil") && role("Store / fulfilment").includes("orders.cancel") && role("Store / fulfilment").includes("returns.manage"),
  "Store / fulfilment can fulfil, cancel and handle returns");
ok(role("Accounts").includes("refunds.issue") && !role("Accounts").includes("orders.fulfil"), "Accounts can issue refunds but not fulfil");
ok(!role("Customer support").some((p) => ["orders.fulfil", "orders.cancel", "returns.manage", "refunds.issue"].includes(p)), "Customer support stays view-only");
const store = await staffWith("Store / fulfilment", "fstore");
const support = await staffWith("Customer support", "fsupp");
ok((await call("PUT", "/staff-api/settings", { values: { "seller.gstin": "33ABCDE1234F1Z5" }, reason: "try" }, store)).status === 403, "only Admin edits seller details");
ok((await call("PUT", "/staff-api/settings", { values: { "seller.gstin": "BAD" }, reason: "Seller details" }, admin)).status === 400, "invalid GSTIN refused");
const seller = await call("PUT", "/staff-api/settings", { values: { "seller.legal_name": "Kuberangold Palace (test)", "seller.address": "1 Test Street, Chennai 600001",
  "seller.state": "Tamil Nadu", "seller.gstin": "33abcde1234f1z5", "seller.pan": "abcde1234f" }, reason: "Synthetic seller details for local review" }, admin);
ok(seller.status === 200 && seller.data.settings.find((s) => s.key === "seller.gstin").value === "33ABCDE1234F1Z5", "Admin saves synthetic seller details");

const mobile = "9" + run + "044";
const c = await call("POST", "/customer-api/session/otp/request", { mobile });
const t = (await call("POST", "/customer-api/session/otp/verify", { challengeId: c.data.challengeId, code: c.data.developmentOtp })).data.token;
const home = (await call("POST", "/customer-api/addresses", { fullName: "Fulfil Test", mobile, line1: "4 Test Lane", line2: "Anna Nagar", landmark: "",
  city: "Chennai", state: "Tamil Nadu", pin: "600001", isDefault: true }, t)).data;
ok(home.addressType === "home", "a new address is Home by default");
ok((await call("POST", "/customer-api/addresses", { fullName: "Fulfil Test", mobile, line1: "5 Office Road", line2: "Guindy", landmark: "", city: "Chennai",
  state: "Tamil Nadu", pin: "600001", isDefault: false, addressType: "office" }, t)).status === 400, "only Home or Work allowed");
const work = (await call("POST", "/customer-api/addresses", { fullName: "Fulfil Test", mobile, line1: "5 Office Road", line2: "Guindy", landmark: "", city: "Chennai",
  state: "Karnataka", pin: "560001", isDefault: false, addressType: "work" }, t)).data;
ok(work.addressType === "work", "a Work address saves its label");

// Orders to fulfil
const sku = "PAL-SAMPLE-RING-12";
const stockNow = async () => (await call("GET", "/staff-api/stock?query=" + sku, null, admin)).data.find((l) => l.sku === sku).stock;
const original = await stockNow();
if (original < 3) await call("POST", `/staff-api/stock/${sku}/adjustments`, { change: 3 - original, reason: "Fulfilment check: units for tests" }, admin);
const placePaid = async (addressId) => {
  await call("PUT", "/bag-api/bag/lines/" + sku, { quantity: 1, add: false }, t);
  const q = (await call("POST", "/customer-api/checkout/quotes", { addressId }, t)).data;
  const o = (await call("POST", "/customer-api/orders", { quoteId: q.id }, t)).data;
  const p = await call("POST", `/customer-api/orders/${o.number}/payments`, { method: "card", idempotencyKey: crypto.randomUUID(),
    card: { number: "4111111111111111", name: "Fulfil Test", expiryMonth: 12, expiryYear: new Date().getFullYear() + 2, cvv: "123" } }, t);
  await call("POST", `/payments-api/test-gateway/payments/${p.data.payment.reference}/simulate`, { outcome: "success" }, t);
  return o;
};
const o1 = await placePaid(home.id);
ok((await call("GET", "/customer-api/orders/" + o1.number, null, t)).data.shippingAddress.addressType === "home", "the order keeps the address label");
ok((await call("POST", `/staff-api/orders/${o1.number}/pack`, { itemsMatch: true, hallmarkChecked: true, packagingSealed: true }, store)).status === 409, "can't pack before release");
await call("POST", `/staff-api/orders/${o1.number}/release`, {}, store);
ok((await call("GET", "/staff-api/orders?stage=pack&query=" + o1.number, null, support)).data.length === 1, "released order is Ready to pack");
ok((await call("POST", `/staff-api/orders/${o1.number}/pack`, { itemsMatch: true, hallmarkChecked: true, packagingSealed: true }, support)).status === 403, "Customer support can't pack");
ok((await call("POST", `/staff-api/orders/${o1.number}/dispatch`, { carrier: "Test Courier", trackingNumber: "AWB" + run, expectedBy: plusDays(3) }, store)).status === 409, "can't dispatch before packing");
ok((await call("POST", `/staff-api/orders/${o1.number}/pack`, { itemsMatch: true, hallmarkChecked: false, packagingSealed: true }, store)).status === 400, "every checklist item must be ticked");
ok((await call("POST", `/staff-api/orders/${o1.number}/pack`, { lines: [{ sku, huids: ["AB12", "CD34EF"] }], itemsMatch: true, hallmarkChecked: true, packagingSealed: true }, store)).status === 400, "HUIDs are checked");
const packed = await call("POST", `/staff-api/orders/${o1.number}/pack`, { lines: [{ sku, huids: ["ab12cd"] }], itemsMatch: true, hallmarkChecked: true, packagingSealed: true }, store);
ok(packed.status === 200 && packed.data.packing.huids[sku][0] === "AB12CD" && packed.data.order.fulfilmentStatus === "packed", "packed with the HUID recorded");
ok((await call("GET", "/staff-api/orders?stage=dispatch&query=" + o1.number, null, support)).data.length === 1, "packed order is Ready to dispatch");
ok((await call("POST", `/staff-api/orders/${o1.number}/dispatch`, { carrier: "Test Courier", trackingNumber: "AWB" + run, trackingUrl: "http://insecure", expectedBy: plusDays(3) }, store)).status === 400, "tracking link must be https");
ok((await call("POST", `/staff-api/orders/${o1.number}/dispatch`, { carrier: "Test Courier", trackingNumber: "AWB" + run, expectedBy: plusDays(60) }, store)).status === 400, "expected date within 30 days");
const sent = await call("POST", `/staff-api/orders/${o1.number}/dispatch`, { carrier: "Test Courier", trackingNumber: "AWB" + run,
  trackingUrl: "https://tracking.example.test/AWB" + run, expectedBy: plusDays(3), note: "Insured parcel" }, store);
ok(sent.status === 200 && sent.data.order.fulfilmentStatus === "dispatched" && sent.data.order.invoiceNumber?.startsWith("KP-INV-"), "dispatched and invoiced", sent.data.order?.invoiceNumber);
const inv = (await call("GET", `/customer-api/orders/${o1.number}/invoice`, null, t)).data;
const tot = inv.snapshot.totals;
ok(inv.snapshot.intraState === true && Number(tot.cgst) > 0 && Number(tot.igst) === 0 && inv.snapshot.lines[0].huids[0] === "AB12CD", "same-state invoice: CGST + SGST with the HUID");
ok(Math.abs(Number(tot.taxableValue) + Number(tot.cgst) + Number(tot.sgst) - Number(tot.total)) < 0.001, "taxable value plus GST equals the order total", JSON.stringify(tot));
ok((await call("POST", `/staff-api/orders/${o1.number}/dispatch`, { carrier: "X", trackingNumber: "AWB2" }, store)).status === 409, "can't dispatch twice");

// Customer view and the New update badge
let mine = (await call("GET", "/customer-api/orders/" + o1.number, null, t)).data;
ok(mine.shipment.carrier === "Test Courier" && mine.shipment.trackingUrl.startsWith("https://") && mine.hasUpdate === true, "customer sees the shipment, flagged as a new update");
ok(!JSON.stringify(mine).includes("Insured parcel"), "staff notes stay private");
ok((await call("GET", "/customer-api/orders", null, t)).data.find((o) => o.number === o1.number).hasUpdate === false, "opening the order clears the badge");

// Delivery updates
const upd = (status, extra = {}) => call("POST", `/staff-api/orders/${o1.number}/delivery`, { status, ...extra }, store);
ok((await upd("delivered", {})).status === 200, "dispatched straight to delivered is allowed");
ok((await upd("in_transit")).status === 409, "nothing moves after delivered");
mine = (await call("GET", "/customer-api/orders/" + o1.number, null, t)).data;
ok(mine.fulfilmentStatus === "delivered" && mine.deliveredAt && mine.hasUpdate, "customer sees Delivered");

// A second order: failure then reattempt, to another state (IGST)
const o2 = await placePaid(work.id);
await call("POST", `/staff-api/orders/${o2.number}/release`, {}, store);
await call("POST", `/staff-api/orders/${o2.number}/pack`, { itemsMatch: true, hallmarkChecked: true, packagingSealed: true }, store);
await call("POST", `/staff-api/orders/${o2.number}/dispatch`, { carrier: "Test Courier", trackingNumber: "AWB" + run + "B", expectedBy: today }, store);
const inv2 = (await call("GET", `/staff-api/orders/${o2.number}/invoice`, null, support)).data;
ok(inv2.snapshot.intraState === false && Number(inv2.snapshot.totals.igst) > 0 && Number(inv2.snapshot.totals.cgst) === 0, "other-state invoice: IGST");
const u2 = (status, extra = {}) => call("POST", `/staff-api/orders/${o2.number}/delivery`, { status, ...extra }, store);
await u2("in_transit"); await u2("out_for_delivery");
ok((await u2("delivery_failed", { customerDetail: "" })).status === 400, "a failed delivery needs a reason");
ok((await u2("delivery_failed", { customerDetail: "Nobody was available at the address" })).status === 200, "delivery failed with a reason");
ok((await call("GET", "/staff-api/orders?stage=problems&query=" + o2.number, null, support)).data.length === 1, "it shows under Delivery problems");
ok((await u2("in_transit")).data.history.at(-1).type === "reattempt", "reattempt goes back to in transit");
const delayed = (await call("GET", "/staff-api/orders?stage=transit&query=" + o2.number, null, support)).data[0];
ok(delayed && delayed.delayed === false, "not delayed on its expected date");
const counts = (await call("GET", "/staff-api/orders/summary", null, support)).data;
ok("pack" in counts && "dispatch" in counts && "problems" in counts, "overview counts", JSON.stringify(counts));

const now = await stockNow();
await call("POST", `/staff-api/stock/${sku}/adjustments`, { change: original - now, reason: "Fulfilment check: restore sample stock after paid test orders" }, admin);
console.log(failures ? failures + " FAILED" : "ALL PASSED");
