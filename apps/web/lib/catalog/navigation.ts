import { menuFeatures } from "@/content/navigation";
import { bandsWithDesigns } from "@/lib/catalog/price-bands";
import { storefrontImage } from "@/content/home-merchandising";
import { categoryHref, categoryImage, metalNames } from "@/lib/catalog/storefront";
import type { StorefrontSummary } from "@/lib/catalog/types";

export type MenuLink = { label: string; href: string };
export type MegaMenu = {
  categories: (MenuLink & { image: string })[];
  collections: MenuLink[];
  prices: MenuLink[];
  feature: { image: string; title: string; text: string; href: string };
};
export type MenuItem = { label: string; href: string; mega?: MegaMenu };

/** Collections listed in a drop-down before "All collections". */
const MENU_COLLECTIONS = 5;
/** Single category links on the bar after the drop-downs: the categories with the most designs. */
const BAR_CATEGORIES = 3;

/**
 * The storefront category bar, its drop-downs and the mobile menu, built from the catalog so every link opens a page with
 * designs in it: only categories, metals and collections with published products appear.
 */
export function buildNavigation(summary: StorefrontSummary): MenuItem[] {
  const collections = summary.collections.slice(0, MENU_COLLECTIONS).map((item) => ({ label: item.name, href: "/collections/" + item.slug }));
  const mega = (metal: string | undefined, feature: { image: string; title: string; text: string }, href: string): MegaMenu => ({
    categories: summary.categories.filter((item) => !metal || item.metals.includes(metal))
      .map((item) => ({ label: item.name, href: categoryHref(item.slug, metal), image: categoryImage(item).url })),
    collections,
    prices: bandsWithDesigns(summary.priceBands).map((band) => ({ label: band.label, href: `${href}${href.includes("?") ? "&" : "?"}price=${band.key}` })),
    feature: { image: storefrontImage(feature.image), title: feature.title, text: feature.text, href },
  });

  const items: MenuItem[] = [{ label: "All Jewellery", href: "/shop", mega: mega(undefined, menuFeatures.all, "/shop") }];
  for (const metal of ["gold", "silver"] as const) {
    if (summary.metals.includes(metal)) {
      items.push({ label: metalNames[metal] + " Jewellery", href: "/shop?metal=" + metal, mega: mega(metal, menuFeatures[metal], "/shop?metal=" + metal) });
    }
  }
  if (summary.collections.length) items.push({ label: "Collections", href: "/collections" });
  [...summary.categories].sort((a, b) => (a.position ?? 100) - (b.position ?? 100) || b.products - a.products || a.name.localeCompare(b.name))
    .slice(0, BAR_CATEGORIES)
    .forEach((item) => items.push({ label: item.name, href: categoryHref(item.slug) }));
  items.push({ label: "Gifting", href: "/#gifting" });
  return items;
}
