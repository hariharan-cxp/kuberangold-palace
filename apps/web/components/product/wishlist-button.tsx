"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { customerSetWishlisted, customerWishlistSlugs } from "@/lib/account/wishlist-actions";
import { announceWishlist, wishlistChangedEvent, type WishlistChanged } from "@/lib/bag/bag-events";

// One request per page for all hearts; the cache is keyed by path so it refreshes after sign-in or sign-out.
let cached: { path: string; slugs: Promise<string[] | null> } | null = null;
function wishlistSlugs(path: string) {
  if (cached?.path !== path) cached = { path, slugs: customerWishlistSlugs().catch(() => null) };
  return cached.slugs;
}

/** Heart toggle. Signed-out shoppers go to sign-in and come back to this page. */
export function WishlistButton({ slug, name, className, size = 20 }: { slug: string; name: string; className: string; size?: number }) {
  const path = usePathname();
  const router = useRouter();
  const [on, setOn] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    let current = true;
    wishlistSlugs(path).then((slugs) => { if (current) setOn(Boolean(slugs?.includes(slug))); });
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<WishlistChanged>).detail;
      if (detail.slug === slug) setOn(detail.wishlisted);
    };
    window.addEventListener(wishlistChangedEvent, sync);
    return () => { current = false; window.removeEventListener(wishlistChangedEvent, sync); };
  }, [path, slug]);

  return <button type="button" className={className} aria-pressed={on} disabled={pending}
    aria-label={on ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
    onClick={() => start(async () => {
      const next = !on;
      setOn(next);
      const result = await customerSetWishlisted(slug, next);
      if (result.signIn) {
        setOn(false);
        router.push("/account/sign-in?next=" + encodeURIComponent(path));
        return;
      }
      if (!result.ok) { setOn(!next); return; }
      cached = null;
      announceWishlist({ slug, wishlisted: next });
    })}>
    <Icon name="heart" size={size} fill={on ? "currentColor" : "none"} />
  </button>;
}
