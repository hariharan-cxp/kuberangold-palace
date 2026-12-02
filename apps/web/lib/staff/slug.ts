/**
 * The URL slug for a new product or collection, made from its name: "Celebration Classic Gold Band" becomes
 * "celebration-classic-gold-band". Accents are dropped, "&" becomes "and", and anything else that isn't a letter or digit
 * becomes a hyphen. Slugs are at most 100 characters, cut at a word. A name with no Latin letters or digits gets the
 * fallback ("product" or "collection").
 */
export function slugify(name: string, fallback: string, max = 100) {
  let slug = name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (slug.length > max) slug = slug.slice(0, max).replace(/-[^-]*$/, "") || slug.slice(0, max);
  return slug || fallback;
}

/** The first of slug, slug-2, slug-3, … that isn't taken, so a new item never overwrites an existing one with the same name. */
export function uniqueSlug(slug: string, taken: Iterable<string>, max = 100) {
  const used = new Set(taken);
  if (!used.has(slug)) return slug;
  for (let n = 2; ; n++) {
    const suffix = "-" + n;
    const candidate = slug.slice(0, max - suffix.length).replace(/-+$/, "") + suffix;
    if (!used.has(candidate)) return candidate;
  }
}
