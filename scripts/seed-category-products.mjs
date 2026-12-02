// Adds synthetic demo designs to the categories that have none (Jhumkas, Chokers, Chains, Bracelets, Nose Pins), so every
// default category has something to show for local review. Usage: node scripts/seed-category-products.mjs .env
// Saves through the staff API like the product form (validated, logged, opening stock recorded). Designs whose slug already
// exists are skipped, so it is safe to run again. Names and prices are made up; photos are the licensed storefront images.
import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(process.argv[2] ?? ".env", "utf8").split("\n").filter((l) => l.includes("="))
  .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]));
const base = "http://127.0.0.1:8081";
const token = (await (await fetch(base + "/staff-api/session", { method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: env.PALACE_STAFF_EMAIL, password: env.PALACE_STAFF_PASSWORD }) })).json()).token;
const headers = { "Content-Type": "application/json", Authorization: "Bearer " + token };
const slugify = (name) => name.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const photo = (name) => `/images/storefront/${name}.webp`;

// [category, name, photo, description, sizes as [size, weight g, price ₹]]
const designs = [
  ["jhumkas", "Kangra Temple Jhumkas", "earrings-kangra-jhumka", "Bell-shaped temple jhumkas with fine granulation and hanging drops.", [["Standard", "6.400", "27850"]]],
  ["jhumkas", "Petite Bell Jhumkas", "earrings-kangra-jhumka", "Small everyday jhumkas with a light, comfortable drop.", [["Small", "3.100", "14250"]]],
  ["jhumkas", "Disc Drop Jhumkas", "earrings-disc-drops", "Polished disc tops with a swinging jhumka below.", [["Standard", "4.800", "21400"]]],
  ["jhumkas", "Kyanite Bead Jhumkas", "earrings-kyanite-drops", "Jhumkas finished with blue kyanite bead drops.", [["Standard", "5.200", "24900"]]],
  ["chokers", "Beaded Gold Collar Choker", "necklace-bead-collar", "A close-fitting collar of polished gold beads.", [["16 in", "14.200", "38900"], ["18 in", "15.600", "42600"]]],
  ["chokers", "Fringe Festive Choker", "necklace-fringe", "A festive choker with a fine fringe of gold drops.", [["16 in", "16.800", "45800"]]],
  ["chokers", "Enamel Link Choker", "necklace-enamel-link", "Linked enamel panels set in a short gold choker.", [["15 in", "9.400", "29600"]]],
  ["chokers", "Gemstone Strand Choker", "necklace-gemstone-strand", "A single strand of gemstones on a gold choker chain.", [["16 in", "11.300", "33400"]]],
  ["chains", "Classic Rope Chain", "chain-rope", "A twisted rope chain for pendants or wearing on its own.", [["18 in", "5.800", "26200"], ["20 in", "6.400", "28900"]]],
  ["chains", "Paperclip Link Chain", "feature-paperclip-chain", "Long flat paperclip links with a modern finish.", [["18 in", "4.200", "19600"], ["22 in", "5.100", "23700"]]],
  ["chains", "Fine Everyday Chain", "chain-rope", "A light chain sized for daily wear.", [["16 in", "2.400", "11400"], ["18 in", "2.700", "12800"]]],
  ["chains", "Long Layering Chain", "feature-paperclip-chain", "A longer chain made for layering with shorter pieces.", [["24 in", "5.600", "25900"]]],
  ["bracelets", "Spiral Gold Bracelet", "bracelet-spiral", "An open spiral bracelet that slips on easily.", [["Medium", "6.200", "27400"]]],
  ["bracelets", "Woven Link Bracelet", "bangle-woven", "Woven gold links with a box clasp.", [["Medium", "5.400", "24100"], ["Large", "5.900", "26300"]]],
  ["bracelets", "Heritage Cuff Bracelet", "bangle-heritage", "A carved heritage-style cuff with a hinged opening.", [["Medium", "8.900", "39200"]]],
  ["bracelets", "Slim Everyday Bracelet", "bracelet-spiral", "A slim bracelet for everyday stacking.", [["Small", "2.600", "12300"], ["Medium", "2.900", "13600"]]],
  ["nosepins", "Mini Jhumka Nose Pin", "nosepin-jhumka-ring", "A tiny jhumka drop on a screw-back nose pin.", [["Screw back", "0.450", "3150"]]],
  ["nosepins", "Plain Gold Stud Nose Pin", "nosepin-jhumka-ring", "A plain polished stud for everyday wear.", [["Screw back", "0.300", "2250"]]],
  ["nosepins", "Flower Nose Pin", "nosepin-jhumka-ring", "A small flower-shaped nose pin.", [["Screw back", "0.380", "2790"]]],
  ["nosepins", "Gold Nose Ring", "nosepin-jhumka-ring", "A thin hoop nose ring with a clicker closing.", [["8 mm", "0.520", "3590"]]],
];

const existing = new Set((await (await fetch(base + "/catalog/staff/products", { headers })).json()).map((p) => p.slug));
let added = 0, n = 0;
for (const [category, name, image, description, sizes] of designs) {
  n++;
  const slug = slugify(name);
  if (existing.has(slug)) { console.log("skip  " + slug); continue; }
  const product = {
    slug, category, status: "published", revision: 0,
    details: { name, description: description + " Synthetic catalogue entry for local review.", metal: "gold", media: [{ url: photo(image), alt: name }] },
    variants: sizes.map(([size, weight, price], i) => ({ sku: `PAL-CAT-${String(n).padStart(3, "0")}-${i + 1}`, stock: 12 + i * 3, price: price + ".00",
      details: { size, purity: "22K (916)", weight } })),
  };
  const r = await fetch(base + "/catalog/staff/products/" + slug, { method: "PUT", headers, body: JSON.stringify({ product, reason: "Demo designs for local review" }) });
  console.log((r.ok ? "added " : "FAIL  ") + category.padEnd(10) + slug + (r.ok ? "" : "  " + (await r.text()).slice(0, 160)));
  if (r.ok) added++;
}
console.log(`\n${added} designs added`);
