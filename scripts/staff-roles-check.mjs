// Exercises staff roles and team rules against a local Palace API. Usage: node scripts/staff-roles-check.mjs .env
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

const admin = await signIn(env.PALACE_STAFF_EMAIL, env.PALACE_STAFF_PASSWORD);
const me = (await call("GET", "/staff-api/session", null, admin)).data;
ok(me?.admin && /^KP-STF-\d{3,}$/.test(me.reference), "bootstrap account is Admin with a KP-STF number", me?.reference);
const roles = (await call("GET", "/staff-api/roles", null, admin)).data;
ok(roles.length >= 6 && roles[0].admin, "six ready-made roles, Admin first");
const role = (name) => roles.find((r) => r.name === name);

ok((await call("PUT", "/staff-api/roles/" + role("Admin").id, { name: "Admin", permissions: [], reason: "try" }, admin)).status === 400, "Admin role can't be edited");
ok((await call("POST", "/staff-api/roles", { name: "Escalate", permissions: ["staff.manage"], reason: "test" }, admin)).status === 400,
  "staff.manage can't be given to another role");
ok((await call("POST", "/staff-api/roles", { name: "No reason", permissions: [] }, admin)).status === 400, "a role change needs a reason");
const run = String(Date.now()).slice(-6);
const custom = (await call("POST", "/staff-api/roles", { name: "Photo team " + run, permissions: ["catalog.manage"], reason: "Product photography" }, admin)).data;
ok(custom?.id && !custom.seeded, "custom role created");

const email = `catalog${run}@example.test`, temp = "Temporary-pass-" + run;
const added = await call("POST", "/staff-api/team", { email, fullName: "Test Catalog", roleId: role("Catalog manager").id, temporaryPassword: temp }, admin);
ok(added.status === 200 && added.data.mustChangePassword && /^KP-STF-/.test(added.data.reference), "staff added with a temporary password", added.data?.reference);
const ref = added.data.reference;
ok((await call("POST", "/staff-api/team", { email, fullName: "Dup", roleId: role("Catalog manager").id, temporaryPassword: temp }, admin)).status === 409, "duplicate email refused");
ok((await call("POST", "/staff-api/team", { email: "short" + run + "@example.test", fullName: "Short", roleId: role("Accounts").id, temporaryPassword: "short" }, admin)).status === 400,
  "temporary password under 14 characters refused");

let staff = await signIn(email, temp);
ok(Boolean(staff), "new staff member can sign in");
ok((await call("GET", "/catalog/staff/products", null, staff)).status === 403, "must set a new password before working");
ok((await call("PUT", "/staff-api/session/password", { currentPassword: "wrong", newPassword: "Brand-new-pass-" + run }, staff)).status === 400, "wrong current password refused");
ok((await call("PUT", "/staff-api/session/password", { currentPassword: temp, newPassword: "Brand-new-pass-" + run }, staff)).status === 204, "password changed");
ok((await call("GET", "/catalog/staff/products", null, staff)).status === 200, "Catalog manager can open products");
ok((await call("GET", "/shipping/staff/pins", null, staff)).status === 403, "Catalog manager can't open shipping");
ok((await call("GET", "/staff-api/team", null, staff)).status === 403, "Catalog manager can't open Team");
ok((await call("GET", "/staff-api/customers", null, staff)).status === 403, "Catalog manager can't open customers");

ok((await call("PUT", `/staff-api/team/${ref}/role`, { roleId: role("Store / fulfilment").id }, admin)).status === 200, "role changed to Store / fulfilment");
ok((await call("GET", "/shipping/staff/pins", null, staff)).status === 200, "new role applies at once: shipping opens");
ok((await call("GET", "/catalog/staff/products", null, staff)).status === 403, "and products are now closed");

const store = role("Store / fulfilment");
ok((await call("PUT", "/staff-api/roles/" + store.id, { name: store.name, description: store.description, permissions: ["orders.view"], reason: "Test removing shipping" }, admin)).status === 200,
  "ready-made role edited");
ok((await call("GET", "/shipping/staff/pins", null, staff)).status === 403, "edited role takes effect");
const reset = await call("POST", `/staff-api/roles/${store.id}/reset`, { reason: "Back to default" }, admin);
ok(reset.status === 200 && reset.data.permissions.includes("shipping.manage") && !reset.data.changedFromDefault, "reset restores default permissions");
ok((await call("GET", "/shipping/staff/pins", null, staff)).status === 200, "shipping opens again after reset");
ok((await call("DELETE", `/staff-api/roles/${store.id}?reason=test`, null, admin)).status === 400, "ready-made role can't be deleted");

ok((await call("PUT", `/staff-api/team/${ref}/role`, { roleId: custom.id }, admin)).status === 200, "moved to the custom role");
ok((await call("DELETE", `/staff-api/roles/${custom.id}?reason=test`, null, admin)).status === 409, "role in use can't be deleted");
ok((await call("PUT", `/staff-api/team/${ref}/role`, { roleId: role("Customer support").id }, admin)).status === 200, "moved off the custom role");
ok((await call("DELETE", `/staff-api/roles/${custom.id}?reason=No longer needed`, null, admin)).status === 204, "unused custom role deleted");

ok((await call("PUT", `/staff-api/team/${me.reference}/active`, { active: false }, admin)).status === 400, "Admin can't deactivate themselves");
ok((await call("PUT", `/staff-api/team/${me.reference}/role`, { roleId: role("Accounts").id }, admin)).status === 400, "Admin can't demote themselves");

const resetPw = await call("POST", `/staff-api/team/${ref}/password`, { temporaryPassword: "Another-temp-" + run }, admin);
ok(resetPw.status === 200 && resetPw.data.mustChangePassword, "Admin reset the password");
ok((await call("GET", "/staff-api/session", null, staff)).status === 401, "reset ends the staff member's sessions");
staff = await signIn(email, "Another-temp-" + run);
ok((await call("GET", "/staff-api/customers", null, staff)).status === 403, "temporary password must be changed again");

ok((await call("PUT", `/staff-api/team/${ref}/active`, { active: false }, admin)).status === 200, "staff member deactivated");
ok((await call("GET", "/staff-api/session", null, staff)).status === 401, "deactivation ends their session");
ok(!(await signIn(email, "Another-temp-" + run)), "deactivated staff can't sign in");
ok((await call("GET", "/staff-api/customers", null, admin)).status === 200, "Admin still has every permission");
console.log(failures ? failures + " FAILED" : "ALL PASSED");
