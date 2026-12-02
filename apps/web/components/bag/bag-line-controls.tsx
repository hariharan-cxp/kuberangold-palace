"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { customerSetWishlisted } from "@/lib/account/wishlist-actions";
import { loadBag, removeFromBag, setBagQuantity } from "@/lib/bag/bag-actions";
import { announceBag, announceWishlist } from "@/lib/bag/bag-events";
import type { BagLine, BagView } from "@/lib/bag/types";

/** Quantity stepper, Remove and Move to wishlist for one bag line. */
export function BagLineControls({ line, signedIn }: { line: BagLine; signedIn: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const purchasable = line.status !== "out_of_stock" && line.status !== "unavailable";

  const apply = (work: () => Promise<{ bag: BagView; error?: string }>) => start(async () => {
    const result = await work();
    setError(result.error);
    announceBag({ bag: result.bag });
  });

  return <div className="sf-line-controls" aria-busy={pending}>
    {purchasable && <div className="sf-stepper" role="group" aria-label={`Quantity for ${line.name}`}>
      <button type="button" aria-label="Decrease quantity" disabled={pending || line.quantity <= 1}
        onClick={() => apply(() => setBagQuantity(line.sku, line.quantity - 1))}><Icon name="minus" size={16} /></button>
      <output aria-live="polite">{line.quantity}</output>
      <button type="button" aria-label="Increase quantity" disabled={pending || line.quantity >= line.maxQuantity}
        onClick={() => apply(() => setBagQuantity(line.sku, line.quantity + 1))}><Icon name="plus" size={16} /></button>
    </div>}
    <button type="button" className="sf-text-button" disabled={pending} onClick={() => apply(() => removeFromBag(line.sku))}>
      <Icon name="trash" size={16} />Remove
    </button>
    {signedIn && <button type="button" className="sf-text-button" disabled={pending} onClick={() => apply(async () => {
      const saved = await customerSetWishlisted(line.productSlug, true);
      if (!saved.ok) return { bag: await loadBag(), error: saved.error ?? "Couldn't move this to your wishlist." };
      announceWishlist({ slug: line.productSlug, wishlisted: true });
      return removeFromBag(line.sku);
    })}><Icon name="heart" size={16} />Move to wishlist</button>}
    {error && <p className="sf-line-notice sf-line-notice--out_of_stock" role="alert">{error}</p>}
  </div>;
}
