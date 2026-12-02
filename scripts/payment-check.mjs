// Exercises the local test gateway: card, net banking and UPI attempts, failure and retry, duplicate and
// unsigned callbacks, a pending UPI holding stock past the 15-minute hold, and late payments flagged for refund.
// Needs PALACE_TEST_GATEWAY_ENABLED=true and the development OTP preview. Creates synthetic customers and orders.
// Usage: node scripts/payment-check.mjs .env
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const env = Object.fromEntries(readFileSync(process.argv[2] ?? ".env", "utf8").split("\n").filter((l) => l.includes("="))
  .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const API = "http://127.0.0.1:8081";
const call = async (method, path, body, token, headers = {}) => {
  const r = await fetch(API + path, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: "Bearer " + token } : {}), ...headers },
    body: typeof body === "string" ? body : body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, data };
};
let failures = 0;
const ok = (cond, label, extra = "") => { console.log((cond ? "PASS " : "FAIL ") + label + (extra ? "  " + extra : "")); if (!cond) failures++; };
const sql = (q) => execFileSync("docker", ["exec", "kuberangold-palace-postgres-1", "sh", "-c", `psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc "${q}"`]).toString().trim();
const run = String(Date.now()).slice(-6);
const key = () => crypto.randomUUID();
const staff = (await call("POST", "/staff-api/session", { email: env.PALACE_STAFF_EMAIL, password: env.PALACE_STAFF_PASSWORD })).data.token;
const sku = "PAL-SAMPLE-RING-12";
const stockNow = async () => (await call("GET", "/staff-api/stock?query=" + sku, null, staff)).data.find((l) => l.sku === sku).stock;
const original = await stockNow();
if (original < 4) await call("POST", `/staff-api/stock/${sku}/adjustments`, { change: 4 - original, reason: "Payment check: units for tests" }, staff);
const base = await stockNow();

const c = await call("POST", "/customer-api/session/otp/request", { mobile: "9" + run + "068" });
const t = (await call("POST", "/customer-api/session/otp/verify", { challengeId: c.data.challengeId, code: c.data.developmentOtp })).data.token;
const address = (await call("POST", "/customer-api/addresses", { fullName: "Payment Test", mobile: "9" + run + "068", line1: "7 Test Road", line2: "Anna Nagar",
  landmark: "", city: "Chennai", state: "Tamil Nadu", pin: "600001", isDefault: true }, t)).data;
const newOrder = async () => {
  await call("PUT", "/bag-api/bag/lines/" + sku, { quantity: 1, add: false }, t);
  const q = (await call("POST", "/customer-api/checkout/quotes", { addressId: address.id }, t)).data;
  return (await call("POST", "/customer-api/orders", { quoteId: q.id }, t)).data;
};
const pay = (number, body) => call("POST", `/customer-api/orders/${number}/payments`, { idempotencyKey: key(), ...body }, t);
const simulate = (ref, outcome) => call("POST", `/payments-api/test-gateway/payments/${ref}/simulate`, { outcome }, t);
const order = async (n) => (await call("GET", "/customer-api/orders/" + n, null, t)).data;
const card = (number) => ({ method: "card", card: { number, name: "Test Shopper", expiryMonth: 12, expiryYear: new Date().getFullYear() + 2, cvv: "123" } });

// Card: declined, then retry on the same order, then success
const o1 = await newOrder();
ok(o1?.status === "pending_payment", "order placed", o1?.number);
ok((await pay(o1.number, card("4242424242424243"))).status === 400, "a non-test card number is refused");
ok((await pay(o1.number, card("4111111111111112"))).status === 400, "an invalid card number is refused");
const declined = await pay(o1.number, card("4000000000000002"));
ok(declined.status === 201 && declined.data.payment.status === "failed" && declined.data.next.type === "failed", "declined test card fails at once",
  declined.data?.payment?.failureReason);
ok((await order(o1.number)).status === "payment_failed", "order shows Payment failed and keeps its reservation");
ok(await stockNow() === base - 1, "stock still reserved after the failure");
const k = key();
const first = await call("POST", `/customer-api/orders/${o1.number}/payments`, { idempotencyKey: k, ...card("4111111111111111") }, t);
const repeat = await call("POST", `/customer-api/orders/${o1.number}/payments`, { idempotencyKey: k, ...card("4111111111111111") }, t);
ok(first.data.next.type === "redirect" && first.data.next.url.startsWith("/checkout/test-gateway/KP-PAY-"), "approved test card goes to the gateway page");
ok(repeat.data.payment.reference === first.data.payment.reference, "repeating the start request returns the same attempt");
ok(first.data.payment.instrument === "Visa •••• 1111" && !JSON.stringify(first.data).includes("4111111111111111"), "only brand and last four digits are kept");
ok(sql(`select count(*) from palace.payment_event e join palace.payment p on p.id = e.payment_id where e.detail like '%4111111111111111%' or e.detail like '%123%'`) === "0",
  "no card number or CVV in payment records");
const ref1 = first.data.payment.reference;
const ok1 = await simulate(ref1, "success");
ok(ok1.data?.result === "APPLIED", "gateway success applied");
const paid = await order(o1.number);
ok(paid.status === "paid" && paid.reservedUntil === null && paid.events.some((e) => e.type === "payment_confirmed"), "order is paid: Payment confirmed");
ok(await stockNow() === base - 1, "paid order keeps its unit out of stock");
ok((await simulate(ref1, "success")).data?.result === "DUPLICATE", "a repeated callback is ignored");
ok((await simulate(ref1, "failure")).data?.result === "IGNORED", "a late failure for a finished payment is ignored");
ok((await order(o1.number)).status === "paid", "order stays paid");
ok((await pay(o1.number, card("4111111111111111"))).status === 409, "a paid order can't be paid again");
ok((await call("GET", "/bag-api/bag", null, t)).data.count === 0, "paid items leave the bag");

// Signature
const forged = JSON.stringify({ eventId: "forged-" + run, paymentReference: ref1, outcome: "success" });
ok((await call("POST", "/payments-api/test-gateway/callback", forged, null, { "Content-Type": "application/json", "X-Palace-Signature": "00" })).status === 401,
  "an unsigned or forged callback is refused");

// Net banking failure then UPI QR success
const o2 = await newOrder();
ok((await pay(o2.number, { method: "netbanking", bank: "NOPE" })).status === 400, "unknown bank refused");
const nb = await pay(o2.number, { method: "netbanking", bank: "HDFC" });
ok(nb.data.payment.instrument === "HDFC Bank" && nb.data.next.type === "redirect", "net banking goes to the gateway page");
await simulate(nb.data.payment.reference, "failure");
const failedOrder = await order(o2.number);
ok(failedOrder.status === "payment_failed", "net banking cancelled: Payment failed");
const qr = await pay(o2.number, { method: "upi", upiMode: "qr" });
ok(qr.data.next.type === "qr" && qr.data.next.qrPayload.startsWith("upi://pay?") && qr.data.next.qrPayload.includes(qr.data.payment.reference), "UPI QR returns a QR payload");
await simulate(qr.data.payment.reference, "success");
ok((await order(o2.number)).status === "paid", "UPI QR success pays the order after an earlier failure");

// UPI ID pending keeps the hold beyond 15 minutes
const o3 = await newOrder();
ok((await pay(o3.number, { method: "upi", upiMode: "id", upiId: "not a vpa" })).status === 400, "invalid UPI ID refused");
const pending = await pay(o3.number, { method: "upi", upiMode: "id", upiId: "shopper.test@okbank" });
ok(pending.data.payment.status === "pending" && pending.data.payment.instrument === "UPI ID s•••t@okbank", "UPI ID request is pending, ID masked");
sql(`update palace.customer_order set reserved_until = now() - interval '1 minute' where number = '${o3.number}'`);
await new Promise((r) => setTimeout(r, 35000));
ok((await order(o3.number)).status === "pending_payment" && await stockNow() === base - 3, "a pending bank payment keeps the reservation past 15 minutes");
await simulate(pending.data.payment.reference, "success");
ok((await order(o3.number)).status === "paid", "the bank's later approval pays the order");

// Late payment on an expired order is flagged for refund
const o4 = await newOrder();
const late = await pay(o4.number, card("5555555555554444"));
sql(`update palace.customer_order set reserved_until = now() - interval '1 minute' where number = '${o4.number}'`);
ok((await order(o4.number)).status === "expired", "unpaid order with an unfinished card attempt expires");
await simulate(late.data.payment.reference, "success");
const lateOrder = await order(o4.number);
ok(lateOrder.status === "expired" && lateOrder.events.at(-1).type === "refund_needed", "money after expiry is flagged for refund, order stays expired");
ok(sql(`select needs_refund from palace.payment where reference = '${late.data.payment.reference}'`) === "t", "payment marked needs refund");

// Payments list
const list = (await call("GET", `/customer-api/orders/${o1.number}/payments`, null, t)).data;
ok(list.length === 2 && list[0].status === "succeeded" && list[1].status === "failed", "order lists its attempts, newest first");

// Restore stock: three paid orders hold three units of the sample ring.
const after = await stockNow();
await call("POST", `/staff-api/stock/${sku}/adjustments`, { change: original - after, reason: "Payment check: restore sample stock after test orders" }, staff);
ok(await stockNow() === original, "sample stock restored", String(original));
console.log(failures ? failures + " FAILED" : "ALL PASSED");
