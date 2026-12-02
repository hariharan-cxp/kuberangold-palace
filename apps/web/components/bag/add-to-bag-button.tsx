"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { addToBag } from "@/lib/bag/bag-actions";
import { announceBag } from "@/lib/bag/bag-events";

/** Adds the selected SKU and opens the bag drawer with a confirmation. */
export function AddToBagButton({ sku, available, className = "sf-button sf-button--block", label = "Add to bag" }: {
  sku?: string; available: boolean; className?: string; label?: string;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return <>
    <button type="button" className={className} disabled={!sku || !available || pending} onClick={() => start(async () => {
      if (!sku) return;
      const result = await addToBag(sku);
      setError(result.error);
      announceBag({ bag: result.bag, open: !result.error, message: result.error ? undefined : "Added to your bag" });
    })}>
      <Icon name="bag" size={20} />{!available ? "Out of stock" : pending ? "Adding…" : label}
    </button>
    {error && <p className="sf-line-notice sf-line-notice--out_of_stock" role="alert">{error}</p>}
  </>;
}
