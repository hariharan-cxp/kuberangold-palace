export type Category = { slug: string; name: string };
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
export type StaffProduct = Product<StaffVariant> & { status: string; revision: number };
export type PublicProduct = Product<PublicVariant>;
export type Collection = { slug: string; name: string; image: string; imageAlt: string; products: string[] };
export const formatPrice = (value: string) => Number(value).toLocaleString("en-IN", { style: "currency", currency: "INR" });
