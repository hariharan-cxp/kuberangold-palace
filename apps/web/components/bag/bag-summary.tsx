"use client";

import Link from "next/link";
import { useState } from "react";
import { DeliveryCheck } from "@/components/shipping/delivery-check";
import { Icon } from "@/components/ui/icon";
import type { DeliveryCheck as DeliveryAnswer } from "@/lib/shipping/types";
import { formatPrice } from "@/lib/format/currency";

/** Bag totals with the PIN check that fills in the delivery fee. Checkout recomputes everything on the server. */
export function BagSummary({ itemTotal, count, checkoutReady, initialPin, checkoutHref }: {
  itemTotal: string; count: number; checkoutReady: boolean; initialPin: string | null; checkoutHref: string;
}) {
  const [delivery, setDelivery] = useState<DeliveryAnswer | null>(null);
  const fee = delivery?.serviceable ? Number(delivery.fee ?? 0) : null;
  const payable = fee == null ? null : (Number(itemTotal) + fee).toFixed(2);
  const action = checkoutReady
    ? <Link href={checkoutHref} className="sf-button sf-button--block"><Icon name="lock" size={18} />Secure checkout</Link>
    : <button type="button" className="sf-button sf-button--block" disabled><Icon name="lock" size={18} />Secure checkout</button>;

  return <aside className="sf-summary" aria-labelledby="sf-summary-title">
    <h2 id="sf-summary-title">Order summary</h2>
    <DeliveryCheck compact initialPin={initialPin} onResult={setDelivery} />
    <dl className="sf-totals">
      <dt>Item total ({count} {count === 1 ? "item" : "items"})</dt><dd>{formatPrice(itemTotal)}</dd>
      <dt>Delivery fee</dt><dd>{fee == null ? <span className="sf-muted">Enter PIN code</span> : fee === 0 ? "Free" : formatPrice(String(fee))}</dd>
      <dt className="sf-totals-final">Amount payable</dt><dd className="sf-totals-final">{formatPrice(payable ?? itemTotal)}</dd>
    </dl>
    <p className="sf-muted sf-small">Inclusive of all taxes. Your final total is confirmed at checkout.</p>
    {action}
    {!checkoutReady && <p className="sf-line-notice sf-line-notice--out_of_stock">Remove unavailable items to continue.</p>}
    <Link href="/shop" className="sf-button sf-button--outline sf-button--block">Continue shopping</Link>
    <div className="sf-sticky-total" aria-hidden="true">
      <span><small>Amount payable</small><strong>{formatPrice(payable ?? itemTotal)}</strong></span>
      {checkoutReady ? <Link href={checkoutHref} className="sf-button" tabIndex={-1}>Secure checkout</Link>
        : <span className="sf-button" aria-disabled="true">Secure checkout</span>}
    </div>
  </aside>;
}
