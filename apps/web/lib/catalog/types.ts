/** A category from the staff Categories master. The photo is optional; position is the display order (unset = after, by name). */
export type Category = { slug: string; name: string; image?: string | null; imageAlt?: string | null; position?: number | null; active?: boolean };
export type Media = { url: string; alt: string };
type VariantDetails = {
  size: string; purity: string; weight: string;
  metalCharge?: string; makingCharge?: string; stoneCharge?: string; tax?: string;
};
export type StaffVariant = { sku: string; stock: number; price: string; details: VariantDetails };
export type PublicVariant = Omit<StaffVariant, "stock"> & { available: boolean };
type Product<V> = {
  slug: string; category: string;
  details: { name: string; description: string; metal: string; media: Media[] };
  variants: V[];
};
/** lowStockAt: a size is Low at or below this many units (0 turns the warning off); 2 unless staff change it. */
export type StaffProduct = Product<StaffVariant> & { status: string; revision: number; lowStockAt?: number };
export type PublicProduct = Product<PublicVariant>;
export type Collection = { slug: string; name: string; image: string; imageAlt: string; products: string[]; active: boolean; homepagePosition?: number | null };

/** GET /catalog/storefront: what the header and homepage show. Only categories, metals and collections with published products. */
export type StorefrontCategory = { slug: string; name: string; products: number; metals: string[]; cover: Media | null; position?: number | null };
export type StorefrontCollection = { slug: string; name: string; image: string; imageAlt: string; products: number };
export type StorefrontCard = { slug: string; name: string; category: string; metal: string; image: Media | null; price: string; available: boolean };
export type StorefrontRow = { slug: string; name: string; products: StorefrontCard[] };
export type StorefrontSummary = {
  categories: StorefrontCategory[]; metals: string[]; collections: StorefrontCollection[]; homepage: StorefrontRow[];
  /** Designs per price band (see lib/catalog/price-bands.ts). Absent from the built-in snapshot. */
  priceBands?: { key: string; products: number }[];
};
