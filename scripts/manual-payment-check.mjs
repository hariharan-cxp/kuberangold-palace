// Exercises Staff → Settings (bank details), Manual payment submission, the staff Payments queue, approval,
// rejection, UTR reuse and the overdue flag. Creates synthetic customers, orders and staff (example.test).
// Fills Manual payment with clearly fake test bank details: replace them in Staff → Settings before launch.
// Usage: node scripts/manual-payment-check.mjs .env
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
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const signInStaff = async (email, password) => (await call("POST", "/staff-api/session", { email, password })).data?.token;
const admin = await signInStaff(env.PALACE_STAFF_EMAIL, env.PALACE_STAFF_PASSWORD);
const roles = (await call("GET", "/staff-api/roles", null, admin)).data;
const staffWith = async (roleName, prefix) => {
  const email = `${prefix}${run}@example.test`, temp = "Temporary-pass-" + run;
  await call("POST", "/staff-api/team", { email, fullName: "Test " + roleName, roleId: roles.find((r) => r.name === roleName).id, temporaryPassword: temp }, admin);
  const t = await signInStaff(email, temp); await call("PUT", "/staff-api/session/password", { currentPassword: temp, newPassword: "Own-password-" + run }, t); return t;
};
const accounts = await staffWith("Accounts", "acct");
const support = await staffWith("Customer support", "supp");

// Settings
ok((await call("PUT", "/staff-api/settings", { values: { "manual_payment.enabled": "true" }, reason: "try" }, accounts)).status === 403, "only Admin can change settings");
ok((await call("PUT", "/staff-api/settings", { values: { "manual_payment.ifsc": "BAD" }, reason: "Test details" }, admin)).status === 400, "invalid IFSC refused");
const enableEmpty = await call("PUT", "/staff-api/settings", { values: { "manual_payment.enabled": "true", "manual_payment.account_number": "" }, reason: "Try enabling" }, admin);
ok(enableEmpty.status === 400, "can't switch on Manual payment without bank details");
const saved = await call("PUT", "/staff-api/settings", { values: {
  "manual_payment.account_name": "Kuberangold Palace (test account)", "manual_payment.account_number": "000123456789",
  "manual_payment.ifsc": "test0000001", "manual_payment.bank_name": "Test Bank", "manual_payment.branch": "Local review",
  "manual_payment.upi_id": "palace.test@testbank", "manual_payment.enabled": "true" }, reason: "Synthetic details for local review" }, admin);
ok(saved.status === 200 && saved.data.settings.find((s) => s.key === "manual_payment.ifsc").value === "TEST0000001", "Admin saves test bank details (IFSC uppercased)");
ok(saved.data.events.some((e) => e.key === "manual_payment.enabled" && e.previous === "false" && e.value === "true" && e.reason.startsWith("Synthetic")), "each change is recorded with previous value and reason");

// Customer
const c = await call("POST", "/customer-api/session/otp/request", { mobile: "9" + run + "088" });
const t = (await call("POST", "/customer-api/session/otp/verify", { challengeId: c.data.challengeId, code: c.data.developmentOtp })).data.token;
const options = (await call("GET", "/customer-api/payment-options", null, t)).data;
ok(options.manual?.ifsc === "TEST0000001" && options.manual.upiId === "palace.test@testbank", "payment page offers Manual payment with the bank details");
const address = (await call("POST", "/customer-api/addresses", { fullName: "Manual Test", mobile: "9" + run + "088", line1: "3 Test Lane", line2: "Anna Nagar",
  landmark: "", city: "Chennai", state: "Tamil Nadu", pin: "600001", isDefault: true }, t)).data;
const staffT = admin, sku = "PAL-SAMPLE-RING-12";
const stockNow = async () => (await call("GET", "/staff-api/stock?query=" + sku, null, staffT)).data.find((l) => l.sku === sku).stock;
const original = await stockNow();
if (original < 3) await call("POST", `/staff-api/stock/${sku}/adjustments`, { change: 3 - original, reason: "Manual payment check: units for tests" }, staffT);
const base = await stockNow();
const newOrder = async () => {
  await call("PUT", "/bag-api/bag/lines/" + sku, { quantity: 1, add: false }, t);
  const q = (await call("POST", "/customer-api/checkout/quotes", { addressId: address.id }, t)).data;
  return (await call("POST", "/customer-api/orders", { quoteId: q.id }, t)).data;
};
const manual = (number, body) => call("POST", `/customer-api/orders/${number}/manual-payment`, { idempotencyKey: crypto.randomUUID(), paidOn: today, ...body }, t);
const order = async (n) => (await call("GET", "/customer-api/orders/" + n, null, t)).data;
const utr = "UTR" + run + "001";

const o1 = await newOrder();
ok((await manual(o1.number, { utr: "12", amount: o1.amountPayable })).status === 400, "too-short UTR refused");
ok((await manual(o1.number, { utr, amount: o1.amountPayable, paidOn: "2999-01-01" })).status === 400, "future payment date refused");
const sub = await manual(o1.number, { utr: utr.toLowerCase(), amount: o1.amountPayable, paidFrom: "HDFC savings" });
ok(sub.status === 201 && sub.data.method === "manual" && sub.data.status === "pending" && sub.data.instrument === "UTR " + utr, "UTR submitted, uppercased");
let o = await order(o1.number);
ok(o.status === "payment_under_review" && o.reservedUntil === null, "order is Payment under review with no expiry");
ok(await stockNow() === base - 1, "its items stay reserved");
ok((await call("POST", `/customer-api/orders/${o1.number}/payments`, { method: "upi", upiMode: "qr", idempotencyKey: crypto.randomUUID() }, t)).status === 409,
  "an order under review can't start another payment");
const o2 = await newOrder();
ok((await manual(o2.number, { utr, amount: o2.amountPayable })).status === 409, "a UTR already submitted can't be used again");

// Staff queue
ok((await call("GET", "/staff-api/payments", null, support)).status === 403, "Customer support can't open Payments");
const queue = (await call("GET", "/staff-api/payments", null, accounts)).data;
const row = queue.find((r) => r.paymentReference === sub.data.reference);
ok(row && row.utr === utr && row.customerMobile.startsWith("••••••") && row.paidFrom === "HDFC savings" && !row.overdue, "Accounts sees it awaiting, mobile masked");
sql(`update palace.manual_payment set submitted_at = now() - interval '49 hours' where utr = '${utr}'`);
ok((await call("GET", "/staff-api/payments/" + sub.data.reference, null, accounts)).data.overdue === true, "flagged overdue after 48 hours");
ok((await order(o1.number)).status === "payment_under_review", "still held: nothing happens automatically");
ok((await call("POST", `/staff-api/payments/${sub.data.reference}/approve`, { amountReceived: "100.00", note: "Statement 2 Dec" }, accounts)).status === 400,
  "approval needs the amount received to match the order total");
ok((await call("POST", `/staff-api/payments/${sub.data.reference}/approve`, { amountReceived: o1.amountPayable }, accounts)).status === 400, "approval needs a note");
const approved = await call("POST", `/staff-api/payments/${sub.data.reference}/approve`, { amountReceived: o1.amountPayable, note: "Matched on statement" }, accounts);
ok(approved.status === 200 && approved.data.decision === "approved" && approved.data.decidedBy.startsWith("acct"), "Accounts approves");
o = await order(o1.number);
ok(o.status === "paid" && o.events.at(-1).type === "payment_confirmed", "order is Payment confirmed");
ok((await call("POST", `/staff-api/payments/${sub.data.reference}/reject`, { reason: "Changed my mind" }, accounts)).status === 409, "a decided payment can't be decided again");

// Rejection
const utr2 = "UTR" + run + "002";
const sub2 = await manual(o2.number, { utr: utr2, amount: "24000" });
ok(sub2.status === 201, "second order: UTR submitted with a different amount");
ok((await call("POST", `/staff-api/payments/${sub2.data.reference}/reject`, { reason: "" }, accounts)).status === 400, "rejection needs a reason");
const beforeReject = await stockNow();
const rejected = await call("POST", `/staff-api/payments/${sub2.data.reference}/reject`, { reason: "No credit for this UTR on the statement" }, accounts);
ok(rejected.status === 200 && rejected.data.decision === "rejected", "Accounts rejects");
o = await order(o2.number);
ok(o.status === "payment_rejected" && o.events.at(-1).detail.includes("No credit"), "customer sees Payment not received with the reason");
ok(await stockNow() === beforeReject + 1, "rejection released the stock");

// UTR reuse rules
const o3 = await newOrder();
ok((await manual(o3.number, { utr, amount: o3.amountPayable })).status === 409, "an approved UTR can never be reused");
const resubmit = await manual(o3.number, { utr: utr2, amount: o3.amountPayable });
ok(resubmit.status === 201, "a rejected UTR can be submitted again (for example after a typo)");
await call("POST", `/staff-api/payments/${resubmit.data.reference}/reject`, { reason: "Manual payment check: cleanup" }, accounts);

// Restore stock (one paid test order still holds a unit).
const after = await stockNow();
await call("POST", `/staff-api/stock/${sku}/adjustments`, { change: original - after, reason: "Manual payment check: restore sample stock after paid test order" }, staffT);
ok(await stockNow() === original, "sample stock restored", String(original));
console.log(failures ? failures + " FAILED" : "ALL PASSED");
