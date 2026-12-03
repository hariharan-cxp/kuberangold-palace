// Checks staff photo uploads end to end (API restarted with MediaController, web on 3001). Usage: node scripts/media-check.mjs .env
// Uploads a generated test photo through the web route, fetches it back from /media, and checks the refusals: a photo
// that is too small, a pasted link to this machine, no staff session, and a non-WebP body sent to the API directly.
// The test photo is synthetic; it stays in media-uploads/ but no product uses it.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const sharp = createRequire(new URL("../apps/web/package.json", import.meta.url))("sharp");
const env = Object.fromEntries(readFileSync(process.argv[2] ?? ".env", "utf8").split("\n").filter((l) => l.includes("="))
  .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const api = "http://127.0.0.1:8081", web = "http://127.0.0.1:3001";
let failures = 0;
const ok = (cond, label, extra = "") => { console.log((cond ? "PASS " : "FAIL ") + label + (extra ? "  " + extra : "")); if (!cond) failures++; };

const token = (await (await fetch(api + "/staff-api/session", { method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: env.PALACE_STAFF_EMAIL, password: env.PALACE_STAFF_PASSWORD }) })).json()).token;
ok(Boolean(token), "staff sign-in");
const cookie = { Cookie: "palace_staff=" + token };
const upload = async (buffer, type, kind, headers = cookie) => {
  const form = new FormData();
  form.append("file", new Blob([buffer], { type }), "photo");
  form.append("kind", kind);
  const r = await fetch(web + "/staff/media", { method: "POST", body: form, headers });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};

const photo = await sharp({ create: { width: 2400, height: 1800, channels: 3, background: "#d4af37" } })
  .withExif({ IFD0: { Make: "TestPhone", Copyright: "Synthetic" } }).jpeg().toBuffer();
const good = await upload(photo, "image/jpeg", "product");
ok(good.status === 200 && /^\/media\/[0-9a-f-]{36}\.webp$/.test(good.body.url ?? ""), "a JPG upload is stored as /media/<id>.webp", good.body.url ?? good.body.error);
if (good.body.url) {
  const served = await fetch(web + good.body.url);
  const bytes = Buffer.from(await served.arrayBuffer());
  const meta = served.ok ? await sharp(bytes).metadata() : {};
  ok(served.ok && served.headers.get("content-type") === "image/webp", "the storefront serves it as WebP", String(served.status));
  ok(meta.width === 1600 && meta.height === 1200, "resized to fit 1600 pixels", `${meta.width}x${meta.height}`);
  ok(!meta.exif, "camera details removed");
  ok((served.headers.get("cache-control") ?? "").includes("immutable"), "cached by browsers");
}
const small = await upload(await sharp({ create: { width: 500, height: 500, channels: 3, background: "#fff" } }).png().toBuffer(), "image/png", "product");
ok(small.status === 400 && /800/.test(small.body.error ?? ""), "a 500 × 500 product photo is refused", small.body.error);
ok((await upload(await sharp({ create: { width: 500, height: 500, channels: 3, background: "#fff" } }).png().toBuffer(), "image/png", "category")).status === 200,
  "the same photo is fine for a category (400 minimum)");
const local = await fetch(web + "/staff/media", { method: "POST", headers: { ...cookie, "Content-Type": "application/json" },
  body: JSON.stringify({ url: "https://127.0.0.1:8081/actuator/health", kind: "product" }) });
ok(local.status === 400, "a pasted link to this machine is refused", (await local.json()).error);
ok((await upload(photo, "image/jpeg", "product", {})).status === 401, "no staff session: refused");
ok((await fetch(api + "/catalog/staff/media", { method: "POST", headers: { "Content-Type": "image/webp", Authorization: "Bearer " + token }, body: "not a webp" })).status === 400,
  "the API refuses a body that isn't WebP");
ok((await fetch(web + "/media/../../etc/passwd")).status === 404 && (await fetch(api + "/media/not-a-photo.webp")).status === 404, "only stored photo names are served");

await fetch(api + "/staff-api/session", { method: "DELETE", headers: { Authorization: "Bearer " + token } });
console.log(failures ? `\n${failures} media check(s) failed` : "\nAll media checks passed");
process.exit(failures ? 1 : 0);
