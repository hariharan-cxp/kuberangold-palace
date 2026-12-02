// Fixed parts of the storefront menus. The categories, metals and collections in them come from the catalog
// (lib/catalog/navigation.ts); only price bands and the menus' feature photos are set here.

export const priceLinks = [
  ["Under ₹15,000", "under-15000"],
  ["₹15,000 – ₹30,000", "15000-30000"],
  ["₹30,000 and above", "30000-up"],
] as const;

/** Feature photo in each drop-down. Owner-supplied or openly licensed photos (see /credits). */
export const menuFeatures = {
  all: { image: "banner-ruby-pendant", title: "A Touch of Colour", text: "See every design" },
  gold: { image: "hero-layered-gold-necklaces", title: "Layered Gold", text: "Necklaces, rings and bangles in gold" },
  silver: { image: "silver-ring-opal", title: "The Silver Edit", text: "Sterling pieces for every day" },
} as const;
