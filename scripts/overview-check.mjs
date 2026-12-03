// Exercises the staff Overview (GET /staff-api/overview) against a local Palace API and its database. Usage:
//   node scripts/overview-check.mjs .env
// Checks that every count matches the list it links to, that recent lists are bounded and link to real records, that roles
// only receive the sections they can open, that out-of-stock counts SKUs (not products), that "today" uses India day
// boundaries with each event's own timestamp, and that a failing section is reported as unavailable while the rest loads.
// Creates synthetic staff; briefly changes timestamps, stock and one table name in the local database and restores them.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(process.argv[2] ?? ".env", "utf8").split("\n").filter((l) => l.includes("="))
  .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const base = "http://127.0.0.1:8081";
// Database access for fixtures: local psql with the .env connection when available, otherwise psql inside the Docker container.
// Each statement times out after 30 s so a stuck database or Docker never hangs the check.
const container = process.env.PALACE_DB_CONTAINER ?? "kuberangold-palace-postgres-1";
const localPsql = (() => { try { execFileSync("psql", ["--version"], { stdio: "ignore" }); return Boolean(env.PALACE_DB_USER); } catch { return false; } })();
const sql = (statement) => (localPsql
  ? execFileSync("psql", ["-h", "127.0.0.1", "-p", env.PALACE_DB_PORT || "5434", "-U", env.PALACE_DB_USER, "-d", "palace", "-tAc", statement],
    { encoding: "utf8", timeout: 30_000, env: { ...process.env, PGPASSWORD: env.PALACE_DB_PASSWORD } })
  : execFileSync("docker", ["exec", container, "psql", "-U", "palace", "-d", "palace", "-tAc", statement], { encoding: "utf8", timeout: 30_000 })).trim();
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

const admin = await signIn(env.PALACE_STAFF_EMAIL, env.PALACE_STAFF_PASSWORD);
const overview = async (token = admin) => (await call("GET", "/staff-api/overview", null, token)).data;
const get = async (path, token = admin) => (await call("GET", path, null, token)).data;

// --- Admin sees every section, and every count agrees with its destination list ---
const o = await overview();
ok(o && o.unavailable.length === 0 && ["orders", "today", "payments", "returns", "refunds", "stock", "receipts", "activity", "customers"].every((k) => o[k] !== null)
  && o.draftProducts !== null, "Admin receives every section");
ok((await call("GET", "/staff-api/overview")).status === 401, "signed-out request refused");
for (const [key, stage] of [["ready", "ready"], ["pack", "pack"], ["dispatch", "dispatch"], ["problems", "problems"]]) {
  const list = await get(`/staff-api/orders?stage=${stage}&query=`);
  ok(o.orders[key] === list.length, `orders ${key} matches Orders tab ${stage}`, `${o.orders[key]} = ${list.length}`);
}
ok(o.returns.requested === (await get("/staff-api/returns?state=requested&query=")).length, "Return requests match Returns › Requested");
ok(o.returns.pickedUp === (await get("/staff-api/returns?state=picked_up&query=")).length, "Returns to inspect match Returns › Picked up");
ok(o.refunds.failed === (await get("/staff-api/refunds?state=failed&query=")).refunds.length, "Refunds failed match Refunds › Failed");
ok(o.refunds.needed === (await get("/staff-api/refunds?state=needed&query=")).latePayments.length, "Refunds needed match Refunds › Refund needed");
const awaiting = await get("/staff-api/payments?state=awaiting&query=");
ok(o.payments.awaiting === awaiting.length, "Payments to verify match Payments › Awaiting verification");

// --- "Oldest" waiting times: present exactly when the queue has items, and equal to the earliest item in the list ---
for (const stage of ["ready", "pack", "dispatch", "problems"]) {
  ok((o.orders[stage] > 0) === Boolean(o.orders.oldest[stage]), `oldest ${stage} present only when the stage has orders`);
}
const minOf = (values) => values.filter(Boolean).sort()[0];
const iso = (v) => v && new Date(v).toISOString();
if (awaiting.length) ok(iso(o.payments.oldest) === iso(minOf(awaiting.map((p) => p.submittedAt))), "oldest payment to verify = earliest submitted");
const requested = await get("/staff-api/returns?state=requested&query=");
if (requested.length) ok(iso(o.returns.requestedOldest) === iso(minOf(requested.map((r) => r.requestedAt))), "oldest return request = earliest requested");
const packing = await get("/staff-api/orders?stage=pack&query=");
if (packing.length) ok(iso(o.orders.oldest.pack) === iso(minOf(packing.map((r) => r.releasedAt))), "oldest Ready to pack = earliest release");
for (const [key, empty] of [["requestedOldest", o.returns.requested], ["pickedUpOldest", o.returns.pickedUp], ["failedOldest", o.refunds.failed], ["neededOldest", o.refunds.needed]]) {
  const section = key.startsWith("requested") || key.startsWith("picked") ? o.returns : o.refunds;
  ok((empty > 0) === Boolean(section[key]), `${key} present only when its queue has items`);
}

// --- Recent activity: at most 5, newest first, staff-relevant steps only, linking to real orders ---
const noise = ["expired", "replaced", "payment_started", "note"];
ok(o.activity.length <= 5 && o.activity.every((a, i) => a.kind === "order" && !noise.includes(a.type) && (i === 0 || a.at <= o.activity[i - 1].at)),
  "activity: at most 5 order events, newest first, no automatic noise", o.activity.map((a) => a.type).join());
ok(o.activity.every((a) => a.actor && !a.actor.includes("@")), "activity shows names, not staff emails");
for (const a of o.activity.slice(0, 2)) ok((await call("GET", "/staff-api/orders/" + a.reference, null, admin)).status === 200, "activity opens " + a.reference);
const levels = (await get("/staff-api/stock?query=")).filter((l) => l.productStatus === "published");
const isLow = (l) => l.stock > 0 && l.stock <= (l.lowStockAt ?? 2);
ok(o.stock.out === levels.filter((l) => l.stock === 0).length, "Sizes out of stock match the Stock page's summary (Published)");
ok(o.stock.low === levels.filter(isLow).length, "Sizes running low match the Stock page's summary, each product at its own level (Published)");
const products = (match) => new Set(levels.filter(match).map((l) => l.productSlug)).size;
ok(o.stock.outProducts === products((l) => l.stock === 0), "'in N products' matches Stock › Out of stock (Published)", `${o.stock.outProducts}`);
ok(o.stock.lowProducts === products(isLow), "'in N products' matches Stock › Low (Published)", `${o.stock.lowProducts}`);
const conflicts = await get("/staff-api/customers?status=conflict&query=");
ok(o.customers.conflicts === conflicts.length, "KuberanGold link conflicts match Customers › Conflict", `${o.customers.conflicts}`);
ok((o.customers.conflicts > 0) === Boolean(o.customers.conflictsOldest), "conflicts oldest present only when there are conflicts");
ok(o.draftProducts === (await get("/catalog/staff/products")).filter((p) => p.status === "draft").length, "Draft products match Products › Draft");

// --- Recent lists are bounded, newest first and link to real records; no contact details ---
const recent = o.orders.recent;
ok(recent.length <= 5 && recent.every((r, i) => i === 0 || r.placedAt <= recent[i - 1].placedAt), "recent orders: at most 5, newest first", String(recent.length));
ok(recent.every((r) => !("customerMobile" in r) && !("shippingAddress" in r)), "recent orders carry no mobile number or address");
for (const r of recent) ok((await call("GET", "/staff-api/orders/" + r.number, null, admin)).status === 200, "recent order opens " + r.number);
ok(o.receipts.length <= 5 && o.receipts.every((r) => !("supplierReference" in r)), "recent receipts: at most 5, no supplier invoice number");
for (const r of o.receipts) ok((await call("GET", "/staff-api/stock-receipts/" + r.reference, null, admin)).status === 200, "receipt opens " + r.reference);
ok(o.stock.lowSkus.length <= 5 && o.stock.lowSkus.every((s, i, a) => s.stock >= 1 && s.stock <= (s.lowStockAt ?? 2) && (i === 0 || a[i - 1].stock <= s.stock)),
  "low-stock preview: at most 5, at or below each product's level, lowest first");

// --- Roles receive only the sections they can open ---
const roles = (await call("GET", "/staff-api/roles", null, admin)).data;
const staffWith = async (roleName) => {
  const email = `ov${roleName.split(/\W/)[0].toLowerCase()}${run}@example.test`, temp = "Temporary-pass-" + run, own = "Own-password-" + run;
  await call("POST", "/staff-api/team", { email, fullName: "Overview " + roleName, roleId: roles.find((r) => r.name === roleName).id, temporaryPassword: temp }, admin);
  const t = await signIn(email, temp);
  ok((await call("GET", "/staff-api/overview", null, t)).status === 403, roleName + ": refused until the temporary password is replaced");
  await call("PUT", "/staff-api/session/password", { currentPassword: temp, newPassword: own }, t);
  return t;
};
const present = (data) => Object.keys(data).filter((k) => k !== "unavailable" && data[k] !== null).sort().join(",");
const support = await overview(await staffWith("Customer support"));
ok(present(support) === "activity,customers,orders,refunds,returns,today", "Customer support: orders, today, returns, refunds, activity and customer conflicts", present(support));
const catalog = await overview(await staffWith("Catalog manager"));
ok(present(catalog) === "activity,draftProducts,stock", "Catalog manager: stock, drafts and stock activity only", present(catalog));
ok(catalog.activity.every((a) => a.kind === "stock"), "Catalog manager's activity is stock movements, not orders");
const inventory = await overview(await staffWith("Inventory & vendors"));
ok(present(inventory) === "activity,receipts,stock", "Inventory & vendors: stock, receipts and stock activity only", present(inventory));
const accounts = await overview(await staffWith("Accounts"));
ok(accounts.payments !== null && accounts.stock === null && accounts.receipts === null, "Accounts: payments to verify, no stock", present(accounts));
ok(catalog.customers === null && inventory.customers === null, "roles without customers.view get no Customers card");

// --- Out of stock counts SKUs: two sizes of one product at zero count twice ---
const product = sql(`select p.slug from palace.product p join palace.variant v on v.product_slug = p.slug where p.status = 'published'
  group by p.slug having count(*) >= 2 and bool_and(v.stock > 0) limit 1`);
if (product) {
  const skus = sql(`select sku || '=' || stock from palace.variant where product_slug = '${product}' order by position limit 2`).split("\n").map((l) => l.split("="));
  const before = (await overview()).stock.out;
  try {
    sql(`update palace.variant set stock = 0 where sku in ('${skus[0][0]}', '${skus[1][0]}')`);
    ok((await overview()).stock.out === before + 2, "two sizes of one product at 0 count as two SKUs", `${before} → ${before + 2}`);
  } finally {
    for (const [sku, stock] of skus) sql(`update palace.variant set stock = ${Number(stock)} where sku = '${sku}'`);
  }
} else console.log("SKIP multi-size check: no published product with two stocked sizes");

// --- Today: India day boundaries, each event on its own timestamp ---
const paid = sql(`select o.id || '|' || p.id || '|' || o.placed_at || '|' || p.settled_at || '|' || coalesce(o.delivered_at::text, '')
  from palace.customer_order o join palace.payment p on p.order_id = o.id
  where p.status = 'succeeded' and not p.needs_refund and o.placed_at >= now() - interval '2 hours' and p.settled_at >= now() - interval '2 hours' limit 1`);
if (paid) {
  const [orderId, paymentId, placedAt, settledAt, deliveredAt] = paid.split("|");
  const midnight = "(date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')";
  const t0 = (await overview()).today;
  try {
    sql(`update palace.customer_order set placed_at = ${midnight} - interval '10 minutes', delivered_at = ${midnight} + interval '5 minutes' where id = '${orderId}'`);
    sql(`update palace.payment set settled_at = ${midnight} + interval '10 minutes' where id = '${paymentId}'`);
    const t1 = (await overview()).today;
    ok(t1.ordersPlaced === t0.ordersPlaced - 1, "order placed 23:50 IST yesterday is not placed today", `${t0.ordersPlaced} → ${t1.ordersPlaced}`);
    ok(t1.paymentsConfirmed === t0.paymentsConfirmed, "its payment confirmed 00:10 IST counts today");
    ok(t1.ordersDelivered === t0.ordersDelivered + (deliveredAt ? 0 : 1), "delivered 00:05 IST counts as delivered today");
    sql(`update palace.payment set settled_at = ${midnight} - interval '1 minute' where id = '${paymentId}'`);
    const t2 = (await overview()).today;
    ok(t2.paymentsConfirmed === t0.paymentsConfirmed - 1, "payment confirmed 23:59 IST yesterday is not today");
    ok(Number(t2.amountConfirmed) < Number(t0.amountConfirmed), "amount confirmed drops with it", `${t0.amountConfirmed} → ${t2.amountConfirmed}`);
    sql(`update palace.customer_order set status = 'cancelled' where id = '${orderId}' and status = 'paid'`);
    sql(`update palace.payment set settled_at = ${midnight} + interval '10 minutes' where id = '${paymentId}'`);
    ok((await overview()).today.paymentsConfirmed === t0.paymentsConfirmed, "a paid order whose status later changed still counts on its payment date");
  } finally {
    const status = sql(`select status from palace.customer_order where id = '${orderId}'`);
    if (status === "cancelled") sql(`update palace.customer_order set status = 'paid' where id = '${orderId}' and cancelled_at is null`);
    sql(`update palace.customer_order set placed_at = '${placedAt}', delivered_at = ${deliveredAt ? `'${deliveredAt}'` : "null"} where id = '${orderId}'`);
    sql(`update palace.payment set settled_at = '${settledAt}' where id = '${paymentId}'`);
  }
  ok(JSON.stringify((await overview()).today) === JSON.stringify(t0), "timestamps restored");
} else console.log("SKIP day-boundary check: no order placed and paid in the last 2 hours");

// --- A failing section is reported, the rest still loads ---
try {
  sql("alter table palace.order_return rename to order_return_overview_check");
  const broken = await overview();
  ok(broken.returns === null && broken.unavailable.join() === "returns" && broken.orders !== null && broken.stock !== null,
    "failed returns section is unavailable; other sections load", broken.unavailable.join());
} finally {
  sql("alter table palace.order_return_overview_check rename to order_return");
}
ok((await overview()).unavailable.length === 0, "returns section back after restore");

console.log(failures ? `\n${failures} check(s) failed` : "\nAll overview checks passed");
process.exit(failures ? 1 : 0);
