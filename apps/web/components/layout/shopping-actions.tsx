"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BagDrawer } from "@/components/bag/bag-drawer";
import { AccountDrawer } from "@/components/layout/account-drawer";
import { Icon } from "@/components/ui/icon";
import { headerCounts, type HeaderState } from "@/lib/bag/bag-actions";
import { bagChangedEvent, wishlistChangedEvent, type BagChanged, type WishlistChanged } from "@/lib/bag/bag-events";

// Header Stores, Wishlist, Bag and Account actions. Counts load in the browser so storefront pages stay static.
export function ShoppingActions() {
  const path = usePathname();
  const [counts, setCounts] = useState<HeaderState>({ bag: 0, wishlist: null, greeting: null });

  useEffect(() => {
    let current = true;
    headerCounts().then((next) => { if (current) setCounts(next); }).catch(() => undefined);
    return () => { current = false; };
  }, [path]);

  useEffect(() => {
    const onBag = (event: Event) => setCounts((value) => ({ ...value, bag: (event as CustomEvent<BagChanged>).detail.bag.count }));
    const onWishlist = (event: Event) => {
      const { wishlisted } = (event as CustomEvent<WishlistChanged>).detail;
      setCounts((value) => ({ ...value, wishlist: Math.max(0, (value.wishlist ?? 0) + (wishlisted ? 1 : -1)) }));
    };
    window.addEventListener(bagChangedEvent, onBag);
    window.addEventListener(wishlistChangedEvent, onWishlist);
    return () => {
      window.removeEventListener(bagChangedEvent, onBag);
      window.removeEventListener(wishlistChangedEvent, onWishlist);
    };
  }, []);

  const badge = (count: number | null) => count ? <span className="sf-count" aria-hidden="true">{count > 99 ? "99+" : count}</span> : null;
  return (
    <>
      <nav aria-label="Shopping and account" className="sf-actions">
        <Link href="/#stores" className="sf-action sf-action--wide"><Icon name="store" /><span>Stores</span></Link>
        <Link href="/wishlist" className="sf-action" aria-label={`Wishlist${counts.wishlist ? `, ${counts.wishlist} designs` : ""}`}>
          <Icon name="heart" /><span className="sf-action-label">Wishlist</span>{badge(counts.wishlist)}
        </Link>
        <button type="button" className="sf-action" popoverTarget="sf-bag-panel" aria-label={`Bag${counts.bag ? `, ${counts.bag} items` : ""}`}>
          <Icon name="bag" /><span className="sf-action-label">Bag</span>{badge(counts.bag)}
        </button>
        <button type="button" className="sf-action" popoverTarget="sf-account-panel"
          aria-label={counts.greeting ? `My Palace, signed in as ${counts.greeting}` : "Sign in or create an account"}
          data-tip={counts.greeting ? `Hi, ${counts.greeting}` : undefined}>
          <Icon name="user" /><span className="sf-action-label">Account</span>
        </button>
      </nav>
      <BagDrawer />
      <AccountDrawer greeting={counts.greeting} />
    </>
  );
}
