// Checks Palace ↔ KuberanGold linking and KuberanGold Wallet payments against both local APIs
// (Palace on 8081, KuberanGold on 8080). Creates a synthetic customer in each through their own OTP sign-up.
// Usage: node scripts/kuberangold-wallet-check.mjs .env [funded-kg-mobile]
//   With a funded-kg-mobile (a synthetic KuberanGold customer with verified KYC and wallet funds) it also pays an order.
import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(process.argv[2] ?? ".env", "utf8").split("\n").filter((l) => l.includes("="))
  .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const funded = process.argv[3];
const PALACE = "http://127.0.0.1:8081", KG = "http://127.0.0.1:8080", INTEGRATION = KG + "/api/v1/integrations/palace";
const call = async (base, method, path, body, headers = {}) => {
  const r = await fetch(base + path, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, data, headers: r.headers };
};
const palace = (method, path, body, token) => call(PALACE, method, path, body, token ? { Authorization: "Bearer " + token } : {});
const service = (method, path, body, secret = env.PALACE_KUBERANGOLD_LOOKUP_SECRET) => call(INTEGRATION, method, path, body, secret ? { Authorization: "Bearer " + secret } : {});
let failures = 0;
const ok = (cond, label, extra = "") => { console.log((cond ? "PASS " : "FAIL ") + label + (extra ? "  " + extra : "")); if (!cond) failures++; };
const run = String(Date.now()).slice(-6);

// KuberanGold's own customer OTP sign-up (session cookie + CSRF).
async function kuberangoldSignUp(mobile) {
  let cookie = "";
  const keep = (r) => { const c = r.headers.get("set-cookie"); if (c) cookie = c.split(";")[0]; };
  const csrf = await call(KG, "GET", "/api/v1/customer/auth/csrf"); keep(csrf);
  const h = () => ({ Cookie: cookie, [csrf.data.headerName]: csrf.data.token });
  const otp = await call(KG, "POST", "/api/v1/customer/auth/otp/request", { mobile }, h()); keep(otp);
  const verified = await call(KG, "POST", "/api/v1/customer/auth/otp/verify", { challengeId: otp.data.challengeId, mobile, otp: otp.data.developmentOtp }, h());
  return verified.data;
}
async function palaceSignIn(mobile) {
  let c = await palace("POST", "/customer-api/session/otp/request", { mobile });
  if (c.status === 429) { await new Promise((r) => setTimeout(r, 61000)); c = await palace("POST", "/customer-api/session/otp/request", { mobile }); } // one code a minute per number
  return (await palace("POST", "/customer-api/session/otp/verify", { challengeId: c.data.challengeId, code: c.data.developmentOtp })).data.token;
}

// Service credential
ok((await service("POST", "/wallet/balance", { customerId: crypto.randomUUID(), palaceCustomerId: crypto.randomUUID() }, null)).status === 401, "KuberanGold refuses calls without the service secret");
ok((await service("POST", "/wallet/balance", { customerId: crypto.randomUUID(), palaceCustomerId: crypto.randomUUID() }, "x".repeat(64))).status === 401, "and with a wrong secret");
ok((await call(KG, "POST", "/api/v1/integrations/palace/wallet/debits", {}, { Origin: "http://evil.example" })).status === 401, "browser-style calls get nothing either");

// Lookup and link
const mobile = "9" + run + "055";
const kg = await kuberangoldSignUp(mobile);
ok(kg?.customerReference?.startsWith("KG-CUS-"), "synthetic KuberanGold customer signed up", kg?.customerReference);
ok((await service("POST", "/customer-lookup", { mobile: "9" + run + "056", palaceCustomerId: crypto.randomUUID(), requestId: crypto.randomUUID() })).data.result === "NO_MATCH", "unknown number: NO_MATCH");
const token = await palaceSignIn(mobile);
const account = (await palace("GET", "/customer-api/account", null, token)).data;
ok(JSON.stringify(account).includes('"linked"'), "Palace sign-in linked the KuberanGold account", account?.link?.status ?? account?.kuberangoldLink?.status);
const options = (await palace("GET", "/customer-api/payment-options", null, token)).data;
ok(options.wallet && options.wallet.eligible === false && options.wallet.reason.includes("KYC"), "wallet shown but unavailable until KuberanGold KYC is verified", options.wallet?.reason);
ok((await palace("GET", "/customer-api/payment-options")).data.wallet === null, "signed-out payment options carry no wallet");

// Sample stock: top up for the test orders, restore at the end.
const sku = "PAL-SAMPLE-RING-12";
const admin = (await palace("POST", "/staff-api/session", { email: env.PALACE_STAFF_EMAIL, password: env.PALACE_STAFF_PASSWORD })).data.token;
const stockNow = async () => (await palace("GET", "/staff-api/stock?query=" + sku, null, admin)).data.find((l) => l.sku === sku).stock;
const original = await stockNow();
if (original < 3) await palace("POST", `/staff-api/stock/${sku}/adjustments`, { change: 3 - original, reason: "Wallet check: units for tests" }, admin);

// An order the unverified customer can't pay from the wallet
const address = (await palace("POST", "/customer-api/addresses", { fullName: "Wallet Test", mobile, line1: "1 Gold Street", line2: "Anna Nagar", landmark: "",
  city: "Chennai", state: "Tamil Nadu", pin: "600001", isDefault: true }, token)).data;
const placeOrder = async (t, addressId) => {
  await palace("PUT", "/bag-api/bag/lines/" + sku, { quantity: 1, add: false }, t);
  const q = (await palace("POST", "/customer-api/checkout/quotes", { addressId }, t)).data;
  return (await palace("POST", "/customer-api/orders", { quoteId: q.id }, t)).data;
};
const order = await placeOrder(token, address.id);
const refused = await palace("POST", `/customer-api/orders/${order.number}/payments`, { method: "wallet", idempotencyKey: crypto.randomUUID() }, token);
ok(refused.data?.payment?.status === "failed" && refused.data.payment.failureReason.includes("KYC") && refused.data.next.type === "failed",
  "a wallet payment for an unverified customer fails with the KYC reason", refused.data?.payment?.failureReason);
ok((await palace("GET", "/customer-api/orders/" + order.number, null, token)).data.status === "payment_failed", "the order can still be paid another way");
const link = (await service("POST", "/customer-lookup", { mobile, palaceCustomerId: crypto.randomUUID(), requestId: crypto.randomUUID() })).data;
ok(link.result === "MATCH" && link.walletPaymentsEligible === false, "KuberanGold reports the customer as not wallet-eligible");
ok((await service("POST", "/wallet/debits", { customerId: link.customerId, palaceCustomerId: crypto.randomUUID(), paymentReference: "KP-PAY-999999",
  orderNumber: order.number, amount: "100.00" })).data?.code === "NOT_LINKED", "KuberanGold refuses a debit for a Palace customer it didn't link");
await palace("POST", `/customer-api/orders/${order.number}/payments`, { method: "upi", upiMode: "qr", idempotencyKey: crypto.randomUUID() }, token); // leave as an ordinary unpaid attempt

if (funded) {
  const t2 = await palaceSignIn(funded);
  const opt = (await palace("GET", "/customer-api/payment-options", null, t2)).data.wallet;
  ok(opt?.eligible === true, "funded customer: wallet available", opt?.available);
  const addr = (await palace("POST", "/customer-api/addresses", { fullName: "Wallet Funded", mobile: funded, line1: "2 Gold Street", line2: "Anna Nagar", landmark: "",
    city: "Chennai", state: "Tamil Nadu", pin: "600001", isDefault: true }, t2)).data;
  const o2 = await placeOrder(t2, addr.id);
  const key = crypto.randomUUID();
  const paid = await palace("POST", `/customer-api/orders/${o2.number}/payments`, { method: "wallet", idempotencyKey: key }, t2);
  ok(paid.status === 201 && paid.data.payment.status === "succeeded" && paid.data.next.type === "done", "wallet payment succeeds", paid.data?.payment?.reference);
  const again = await palace("POST", `/customer-api/orders/${o2.number}/payments`, { method: "wallet", idempotencyKey: key }, t2);
  ok(again.data.payment.reference === paid.data.payment.reference, "repeating the request returns the same payment");
  const debit = (await service("GET", "/wallet/debits/" + paid.data.payment.reference)).data;
  ok(debit.orderNumber === o2.number && debit.amount === o2.amountPayable, "KuberanGold stores Palace's payment and order references", debit.transactionId);
  const after = (await palace("GET", "/customer-api/payment-options", null, t2)).data.wallet;
  ok(Number(after.available) === Number(opt.available) - Number(o2.amountPayable), "available balance went down by the order total", after.available);
  ok((await palace("GET", "/customer-api/orders/" + o2.number, null, t2)).data.status === "paid", "order is Payment confirmed");
  const staffView = (await palace("GET", "/staff-api/orders/" + o2.number, null, admin)).data;
  ok(staffView.payments[0].method === "wallet" && staffView.payments[0].status === "succeeded", "staff see the wallet payment");
}
// Unpaid test orders release their units when they expire; put back only what the paid order sold.
const held = 1, target = original;
const now = await stockNow();
if (now + held !== target) await palace("POST", `/staff-api/stock/${sku}/adjustments`, { change: target - now - held, reason: "Wallet check: restore sample stock after paid test order" }, admin);
console.log(failures ? failures + " FAILED" : "ALL PASSED");
