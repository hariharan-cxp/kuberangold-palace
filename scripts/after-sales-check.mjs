// Phase 4 steps 3–6: owner-only access, refunds (test gateway, KuberanGold Wallet, bank transfer, late payments),
// cancellation before dispatch, return to Palace and returns within 7 days. Synthetic data only; needs local KuberanGold.
// Usage: node scripts/after-sales-check.mjs .env
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(process.argv[2] ?? ".env", "utf8").split("\n").filter((l) => l.includes("="))
  .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const API = "http://127.0.0.1:8081", KGI = "http://127.0.0.1:8080/api/v1/integrations/palace";
const raw = async (base, method, path, body, headers = {}) => {
  const r = await fetch(base + path, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, data };
};
const call = (method, path, body, token) => raw(API, method, path, body, token ? { Authorization: "Bearer " + token } : {});
const kg = (method, path, body) => raw(KGI, method, path, body, { Authorization: "Bearer " + env.PALACE_KUBERANGOLD_LOOKUP_SECRET });
const sql = (container, query) => execFileSync("docker", ["exec", container, "sh", "-c", `psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc "${query}"`]).toString().trim();
const palaceSql = (q) => sql("kuberangold-palace-postgres-1", q);
let failures = 0;
const ok = (cond, label, extra = "") => { console.log((cond ? "PASS " : "FAIL ") + label + (extra ? "  " + extra : "")); if (!cond) failures++; };
const run = String(Date.now()).slice(-6);
const plusDays = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const today = plusDays(0);
const signInStaff = async (email, password) => (await call("POST", "/staff-api/session", { email, password })).data?.token;
const admin = await signInStaff(env.PALACE_STAFF_EMAIL, env.PALACE_STAFF_PASSWORD);
const roles = (await call("GET", "/staff-api/roles", null, admin)).data;
const staffWith = async (roleName, prefix) => {
  const email = `${prefix}${run}@example.test`, temp = "Temporary-pass-" + run;
  await call("POST", "/staff-api/team", { email, fullName: "Test " + roleName, roleId: roles.find((r) => r.name === roleName).id, temporaryPassword: temp }, admin);
  const t = await signInStaff(email, temp); await call("PUT", "/staff-api/session/password", { currentPassword: temp, newPassword: "Own-password-" + run }, t); return t;
};
const store = await staffWith("Store / fulfilment", "astore"), accounts = await staffWith("Accounts", "aacct"), support = await staffWith("Customer support", "asupp");
const customer = async (mobile) => {
  let c = await call("POST", "/customer-api/session/otp/request", { mobile });
  if (c.status === 429) { await new Promise((r) => setTimeout(r, 61000)); c = await call("POST", "/customer-api/session/otp/request", { mobile }); }
  return (await call("POST", "/customer-api/session/otp/verify", { challengeId: c.data.challengeId, code: c.data.developmentOtp })).data.token;
};
const mobile = "8" + run + "055", t = await customer(mobile), other = await customer("7" + run + "066");
const address = (await call("POST", "/customer-api/addresses", { fullName: "After Sales", mobile, line1: "9 Test Lane", line2: "Adyar", landmark: "",
  city: "Chennai", state: "Tamil Nadu", pin: "600001", isDefault: true }, t)).data;

const sku = "PAL-SAMPLE-RING-12";
const stockNow = async () => (await call("GET", "/staff-api/stock?query=" + sku, null, admin)).data.find((l) => l.sku === sku).stock;
const original = await stockNow();
await call("POST", `/staff-api/stock/${sku}/adjustments`, { change: 12 - original, reason: "After-sales check: units for test orders" }, admin);
const place = async (quantity = 1) => {
  await call("PUT", "/bag-api/bag/lines/" + sku, { quantity, add: false }, t);
  const q = (await call("POST", "/customer-api/checkout/quotes", { addressId: address.id }, t)).data;
  return (await call("POST", "/customer-api/orders", { quoteId: q.id }, t)).data;
};
const payCard = async (o) => {
  const p = await call("POST", `/customer-api/orders/${o.number}/payments`, { method: "card", idempotencyKey: crypto.randomUUID(),
    card: { number: "4111111111111111", name: "After Sales", expiryMonth: 12, expiryYear: new Date().getFullYear() + 2, cvv: "123" } }, t);
  await call("POST", `/payments-api/test-gateway/payments/${p.data.payment.reference}/simulate`, { outcome: "success" }, t);
  return o;
};
const view = async (n, token = t) => (await call("GET", "/customer-api/orders/" + n, null, token)).data;
const release = (n) => call("POST", `/staff-api/orders/${n}/release`, {}, store);
const pack = (n) => call("POST", `/staff-api/orders/${n}/pack`, { itemsMatch: true, hallmarkChecked: true, packagingSealed: true }, store);
const dispatch = (n) => call("POST", `/staff-api/orders/${n}/dispatch`, { carrier: "Test Courier", trackingNumber: "AWB" + n.slice(-6), expectedBy: plusDays(3) }, store);
const delivery = (n, status, extra = {}) => call("POST", `/staff-api/orders/${n}/delivery`, { status, ...extra }, store);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Step 3: only the owner sees an order and its invoice
const oS = await payCard(await place());
await release(oS.number); await pack(oS.number); await dispatch(oS.number);
ok((await call("GET", "/customer-api/orders/" + oS.number, null, other)).status === 404, "another customer gets 404 for the order");
ok((await call("GET", `/customer-api/orders/${oS.number}/invoice`, null, other)).status === 404, "and for its invoice");
ok((await call("GET", `/customer-api/orders/${oS.number}/invoice`)).status === 401, "signed out: no invoice");
ok((await call("POST", `/customer-api/orders/${oS.number}/cancel`, {}, other)).status === 404, "another customer can't cancel it");

// Step 5: customer cancels before dispatch (card → test gateway refund)
const oA = await payCard(await place());
const afterPlace = await stockNow();
let a = await view(oA.number);
ok(a.cancellable === true, "Cancel offered before release");
const cancelled = await call("POST", `/customer-api/orders/${oA.number}/cancel`, { reason: "Ordered the wrong size" }, t);
await sleep(300);
a = await view(oA.number);
ok(cancelled.status === 200 && a.status === "cancelled" && a.cancellable === false, "customer cancels: order Cancelled");
ok(a.refunds.length === 1 && a.refunds[0].status === "succeeded" && a.refunds[0].destination === "gateway" && a.refunds[0].amount === a.amountPayable,
  "full amount refunded through the gateway", a.refunds[0]?.reference + " " + a.refunds[0]?.providerReference);
ok(await stockNow() === afterPlace + 1, "stock came back once");
ok((await call("POST", `/customer-api/orders/${oA.number}/cancel`, {}, t)).status === 409, "can't cancel twice");
ok(a.events.some((e) => e.type === "refunded"), "refund shows on the timeline");
ok(Number(palaceSql(`select count(*) from palace.stock_movement where reference = '${oA.number}' and kind = 'cancel_restock'`)) === 1, "one cancel_restock movement");

const oB = await payCard(await place());
await release(oB.number); await pack(oB.number);
ok((await view(oB.number)).cancellable === true, "Cancel still offered once packed");
await dispatch(oB.number);
ok((await view(oB.number)).cancellable === false && (await call("POST", `/customer-api/orders/${oB.number}/cancel`, {}, t)).status === 409, "refused after dispatch");

// Staff cancel
const oC = await payCard(await place());
await release(oC.number);
ok((await call("POST", `/staff-api/orders/${oC.number}/cancel`, { reason: "Customer phoned to cancel" }, support)).status === 403, "Customer support can't cancel");
ok((await call("POST", `/staff-api/orders/${oC.number}/cancel`, { reason: "" }, store)).status === 400, "staff cancel needs a reason");
const sc = await call("POST", `/staff-api/orders/${oC.number}/cancel`, { reason: "Customer phoned to cancel" }, store);
ok(sc.status === 200 && sc.data.order.status === "cancelled", "Store cancels with a reason");

// Step 4 P9: a failed gateway refund is retried with the same KP-REF
await call("POST", "/staff-api/refunds/test-gateway-mode", { failing: true }, accounts);
const oD = await payCard(await place());
await call("POST", `/customer-api/orders/${oD.number}/cancel`, {}, t);
await sleep(300);
let r = (await view(oD.number)).refunds[0];
ok(r.status === "failed", "refund fails while the gateway declines", r.failureReason);
ok((await call("GET", "/staff-api/refunds?state=failed&query=" + r.reference, null, support)).data.refunds.length === 1, "it's in Refunds → Failed");
ok((await call("POST", `/staff-api/refunds/${r.reference}/retry`, null, store)).status === 403, "Store can't retry refunds");
let retry = (await call("POST", `/staff-api/refunds/${r.reference}/retry`, null, accounts)).data;
ok(retry.refund.status === "failed" && retry.refund.attempts === 2, "retry while still declining stays failed");
await call("POST", "/staff-api/refunds/test-gateway-mode", { failing: false }, accounts);
retry = (await call("POST", `/staff-api/refunds/${r.reference}/retry`, null, accounts)).data;
ok(retry.refund.status === "succeeded" && retry.events.map((e) => e.type).join() === "created,failed,retried,failed,retried,succeeded", "retry succeeds", retry.events.map((e) => e.type).join());
ok((await call("POST", `/staff-api/refunds/${r.reference}/retry`, null, accounts)).status === 409, "a succeeded refund can't be retried");
ok(palaceSql(`select count(*) from palace.test_gateway_refund where refund_reference = '${r.reference}'`) === "1", "the gateway refunded once");

// Bank transfer refund for a Manual payment
const oE = await place();
const sub = await call("POST", `/customer-api/orders/${oE.number}/manual-payment`, { idempotencyKey: crypto.randomUUID(), paidOn: today, utr: "UTR" + run + "77", amount: oE.amountPayable, paidFrom: "Test bank" }, t);
await call("POST", `/staff-api/payments/${sub.data.reference}/approve`, { amountReceived: oE.amountPayable, note: "Matched on test statement" }, accounts);
await call("POST", `/customer-api/orders/${oE.number}/cancel`, {}, t);
r = (await view(oE.number)).refunds[0];
ok(r.destination === "bank_transfer" && r.status === "pending", "Manual payment: refund waits for a bank transfer");
ok((await call("POST", `/staff-api/refunds/${r.reference}/bank-transfer`, { utr: "1", paidOn: today }, accounts)).status === 400, "UTR checked");
ok((await call("POST", `/staff-api/refunds/${r.reference}/bank-transfer`, { utr: "NEFT" + run, paidOn: plusDays(2) }, accounts)).status === 400, "future date refused");
const bt = await call("POST", `/staff-api/refunds/${r.reference}/bank-transfer`, { utr: "neft" + run, paidOn: today }, accounts);
ok(bt.status === 200 && bt.data.refund.status === "succeeded" && bt.data.refund.providerReference === "NEFT" + run, "bank transfer recorded");
ok((await call("POST", `/staff-api/refunds/${r.reference}/bank-transfer`, { utr: "NEFT" + run, paidOn: today }, accounts)).status === 409, "can't record twice");

// KuberanGold Wallet refund: cancel a synthetic wallet-paid order of the funded customer
const walletOrder = palaceSql("select o.number from palace.customer_order o join palace.payment p on p.order_id = o.id and p.method = 'wallet' and p.status = 'succeeded' and not p.needs_refund where o.status = 'paid' and coalesce(o.fulfilment_status, 'packing') in ('packing', 'packed') order by o.placed_at limit 1");
if (walletOrder) {
  const kgBalance = () => Number(sql("kuberangold-postgres", "select coalesce(sum(amount_inr), 0) from kuberangold.cash_ledger_entries l join kuberangold.customers c using (customer_id) where c.mobile_number like '%9371461055'"));
  const before = kgBalance();
  const wc = await call("POST", `/staff-api/orders/${walletOrder}/cancel`, { reason: "After-sales check: wallet refund" }, store);
  await sleep(500);
  const wr = (await call("GET", "/staff-api/orders/" + walletOrder, null, support)).data.order.refunds[0];
  ok(wc.status === 200 && wr.destination === "wallet" && wr.status === "succeeded", "wallet order refunded to the KuberanGold Wallet", wr.reference + " → " + wr.providerReference);
  ok(Math.abs(kgBalance() - before - Number(wr.amount)) < 0.001, "KuberanGold balance went up by the refund", `${before} → ${kgBalance()}`);
  const again = await kg("POST", "/wallet/credits", { paymentReference: wr.paymentReference, refundReference: wr.reference, amount: wr.amount });
  ok(again.status === 200 && again.data.transactionId === wr.providerReference && Math.abs(kgBalance() - before - Number(wr.amount)) < 0.001, "repeating the KP-REF returns the same credit, no second credit");
  ok((await kg("POST", "/wallet/credits", { paymentReference: wr.paymentReference, refundReference: "KP-REF-9" + run, amount: "1.00" })).data?.code === "EXCEEDS_DEBIT", "KuberanGold refuses credits beyond the debit");
  ok(sql("kuberangold-postgres", `select entry_type from kuberangold.cash_ledger_entries where reference_id = '${wr.providerReference}'`) === "PALACE_REFUND_CREDIT", "ledger entry is PALACE_REFUND_CREDIT");
} else console.log("SKIP wallet refund: no cancellable wallet-paid order left");

// Late payments flagged Refund needed
const queue = (await call("GET", "/staff-api/refunds?state=needed", null, support)).data;
if (queue.latePayments.length) {
  const late = queue.latePayments[0];
  const lr = await call("POST", `/staff-api/refunds/late-payments/${late.paymentReference}`, null, accounts);
  await sleep(500);
  const done = (await call("GET", "/staff-api/refunds/" + lr.data.refund.reference, null, support)).data.refund;
  ok(lr.status === 200 && done.amount === (Number(late.amount) - Number(late.refunded)).toFixed(2) && ["succeeded", "pending"].includes(done.status), "late payment refunded", `${late.paymentReference} ${done.status}`);
  ok((await call("POST", `/staff-api/refunds/late-payments/${late.paymentReference}`, null, accounts)).status === 409, "refunds never exceed the payment");
} else console.log("SKIP late payment: none flagged");

// P7: delivery failed → returned to Palace
const oF = await payCard(await place());
await release(oF.number); await pack(oF.number); await dispatch(oF.number);
await delivery(oF.number, "delivery_failed", { customerDetail: "Address could not be found" });
const beforeReturn = await stockNow();
const rtp = await delivery(oF.number, "returned_to_palace", { note: "Courier returned it" });
await sleep(300);
const f = await view(oF.number);
ok(rtp.status === 200 && f.fulfilmentStatus === "returned_to_palace" && f.refunds[0]?.status === "succeeded" && f.refunds[0].amount === f.amountPayable, "returned to Palace: full refund");
ok(await stockNow() === beforeReturn + 1, "and restocked");
const fInv = (await call("GET", `/customer-api/orders/${oF.number}/invoice`, null, t)).data;
ok(fInv.creditNotes.length === 1 && fInv.creditNotes[0].snapshot.totals.total === fInv.snapshot.totals.total, "credit note for the whole invoice", fInv.creditNotes[0]?.number);

// Step 6: returns
const oG = await payCard(await place(2));
ok((await call("POST", `/customer-api/orders/${oG.number}/returns`, { lines: [{ sku, quantity: 1 }], reason: "wrong_size" }, t)).status === 409, "no return before delivery");
await release(oG.number); await pack(oG.number); await dispatch(oG.number); await delivery(oG.number, "delivered");
let g = await view(oG.number);
ok(g.returnUntil && g.returnable[sku] === 2, "return offered after delivery, with the window end", g.returnUntil);
ok((await call("POST", `/customer-api/orders/${oG.number}/returns`, { lines: [{ sku, quantity: 3 }], reason: "wrong_size" }, t)).status === 400, "can't return more than ordered");
ok((await call("POST", `/customer-api/orders/${oG.number}/returns`, { lines: [{ sku, quantity: 1 }] }, t)).status === 400, "reason required");
ok((await call("POST", `/customer-api/orders/${oG.number}/returns`, { lines: [{ sku, quantity: 1 }], reason: "other", note: "" }, t)).status === 400, "Other needs a note");
const ret = await call("POST", `/customer-api/orders/${oG.number}/returns`, { lines: [{ sku, quantity: 1 }], reason: "wrong_size", note: "Too small" }, t);
ok(ret.status === 201 && ret.data.status === "requested" && ret.data.amount === "24000.00", "partial return requested", ret.data?.reference);
ok((await call("POST", `/customer-api/orders/${oG.number}/returns`, { lines: [{ sku, quantity: 1 }], reason: "wrong_size" }, t)).status === 409, "one return at a time");
const R = ret.data.reference;
ok((await call("POST", `/staff-api/returns/${R}/approve`, null, support)).status === 403, "Customer support can't approve");
ok((await call("POST", `/staff-api/returns/${R}/picked-up`, null, store)).status === 409, "pickup only after approval");
ok((await call("POST", `/staff-api/returns/${R}/approve`, null, store)).data.status === "approved", "Store approves");
ok((await call("POST", `/staff-api/returns/${R}/picked-up`, null, store)).data.status === "picked_up", "picked up");
ok((await call("POST", `/staff-api/returns/${R}/inspect`, { lines: [] }, store)).status === 400, "every item needs a decision");
const beforeRestock = await stockNow();
const insp = await call("POST", `/staff-api/returns/${R}/inspect`, { lines: [{ sku, disposition: "restock" }] }, store);
await sleep(300);
g = await view(oG.number);
ok(insp.status === 200 && insp.data.creditNoteNumber?.startsWith("KP-CRN-") && await stockNow() === beforeRestock + 1, "restocked with a credit note", insp.data.creditNoteNumber);
const gRefund = g.refunds.find((x) => x.returnReference === R);
ok(gRefund?.amount === "24000.00" && gRefund.status === "succeeded", "refund is the item price, not the delivery fee");
const R2 = (await call("POST", `/customer-api/orders/${oG.number}/returns`, { lines: [{ sku, quantity: 1 }], reason: "damaged" }, t)).data.reference;
ok((await call("POST", `/staff-api/returns/${R2}/reject`, { reason: "" }, store)).status === 400, "rejecting needs a reason");
await call("POST", `/staff-api/returns/${R2}/reject`, { reason: "The photos show wear from use" }, store);
g = await view(oG.number);
ok(g.returns.find((x) => x.reference === R2).rejectionReason === "The photos show wear from use" && g.returnable[sku] === 1, "rejected with a reason; the item can be returned again");
const R3 = (await call("POST", `/customer-api/orders/${oG.number}/returns`, { lines: [{ sku, quantity: 1 }], reason: "damaged" }, t)).data.reference;
await call("POST", `/staff-api/returns/${R3}/approve`, null, store); await call("POST", `/staff-api/returns/${R3}/picked-up`, null, store);
ok((await call("POST", `/staff-api/returns/${R3}/inspect`, { lines: [{ sku, disposition: "write_off" }] }, store)).status === 400, "write-off needs a reason");
const beforeWriteOff = await stockNow();
await call("POST", `/staff-api/returns/${R3}/inspect`, { lines: [{ sku, disposition: "write_off", reason: "Stone missing" }] }, store);
ok(await stockNow() === beforeWriteOff, "write-off adds no stock");
g = await view(oG.number);
ok(g.returnable[sku] === 0 && (await call("POST", `/customer-api/orders/${oG.number}/returns`, { lines: [{ sku, quantity: 1 }], reason: "damaged" }, t)).status === 400, "nothing left to return");
const gInv = (await call("GET", `/customer-api/orders/${oG.number}/invoice`, null, t)).data;
ok(gInv.creditNotes.length === 2 && gInv.creditNotes.every((c) => c.snapshot.totals.total === "24000.00"), "two credit notes of one item each");

// The 7-day window
const oH = await payCard(await place());
await release(oH.number); await pack(oH.number); await dispatch(oH.number); await delivery(oH.number, "delivered");
palaceSql(`update palace.customer_order set delivered_at = now() - interval '8 days' where number = '${oH.number}'`);
const h = await view(oH.number);
ok(!h.returnUntil && (await call("POST", `/customer-api/orders/${oH.number}/returns`, { lines: [{ sku, quantity: 1 }], reason: "changed_mind" }, t)).status === 409, "no returns after 7 days");

const counts = { refunds: (await call("GET", "/staff-api/refunds/summary", null, support)).data, returns: (await call("GET", "/staff-api/returns/summary", null, support)).data };
ok("failed" in counts.refunds && "requested" in counts.returns, "overview counts", JSON.stringify(counts));

await call("POST", `/staff-api/stock/${sku}/adjustments`, { change: original - await stockNow(), reason: "After-sales check: restore sample stock" }, admin);
console.log(failures ? failures + " FAILED" : "ALL PASSED");
