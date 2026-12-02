import type { PublicProduct } from "@/lib/catalog/types";

export type LinkStatus = "not_checked" | "linked" | "no_match" | "ineligible" | "conflict" | "retry_pending";
export type CustomerAccount = {
  mobile: string;
  name?: string | null;
  link: { status: LinkStatus; linkedAt?: string; walletPaymentsAvailable: boolean };
  counts: { bag: number; wishlist: number; addresses: number };
};
export type CustomerAddress = {
  id?: string; fullName: string; mobile: string; line1: string; line2: string; landmark?: string | null;
  city: string; state: string; pin: string; isDefault: boolean; addressType?: "home" | "work" | null;
};
export const addressTypeLabels = { home: "Home", work: "Work" } as const;
export type WishlistItem = { slug: string; name: string; product: PublicProduct | null };
