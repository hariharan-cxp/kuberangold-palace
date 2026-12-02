import type { StorefrontSummary } from "@/lib/catalog/types";

// Built-in catalog snapshot: used only when the Palace API is off and this web server has no saved copy yet (for example
// right after a restart). It lists the database's categories and metals so menus and category tiles still work. It has no
// products or prices, so homepage product rows are left out until the API is back.
// Category photos: the storefront's licensed stock photos (credited on /credits), used whenever a category has no product photo.

export const categoryPhotos: Record<string, string> = {
  rings: "ring-classic-solitaire",
  earrings: "earrings-white-gold-bezel",
  necklaces: "necklace-gemstone-strand",
  chains: "chain-rope",
  pendants: "pendant-diamond-swirl",
  bangles: "bangles-916-stack",
  nosepins: "nosepin-jhumka-ring",
  jhumkas: "earrings-kangra-jhumka",
  chokers: "necklace-bead-collar",
  bracelets: "bracelet-spiral",
};

const category = (slug: string, name: string) => ({ slug, name, products: 0, metals: ["gold", "silver"], cover: null });

export const catalogSnapshot: StorefrontSummary = {
  categories: [
    // The default categories (migration V24), in their default display order.
    category("rings", "Rings"), category("earrings", "Earrings"), category("jhumkas", "Jhumkas"), category("necklaces", "Necklaces"),
    category("chokers", "Chokers"), category("pendants", "Pendants"), category("chains", "Chains"), category("bangles", "Bangles"),
    category("bracelets", "Bracelets"), category("nosepins", "Nose Pins"),
  ],
  metals: ["gold", "silver"],
  collections: [],
  homepage: [],
};
