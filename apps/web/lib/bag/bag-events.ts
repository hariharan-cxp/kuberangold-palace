import type { BagView } from "@/lib/bag/types";

// Browser events that keep the header counts, bag drawer and wishlist hearts in step without a page reload.
export const bagChangedEvent = "palace:bag-changed";
export const wishlistChangedEvent = "palace:wishlist-changed";

export type BagChanged = { bag: BagView; open?: boolean; message?: string };
export type WishlistChanged = { slug: string; wishlisted: boolean };

export function announceBag(detail: BagChanged) {
  window.dispatchEvent(new CustomEvent<BagChanged>(bagChangedEvent, { detail }));
}

export function announceWishlist(detail: WishlistChanged) {
  window.dispatchEvent(new CustomEvent<WishlistChanged>(wishlistChangedEvent, { detail }));
}
