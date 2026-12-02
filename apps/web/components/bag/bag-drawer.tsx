"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { loadBag } from "@/lib/bag/bag-actions";
import { bagChangedEvent, type BagChanged } from "@/lib/bag/bag-events";
import { bagLineNotice } from "@/lib/bag/bag-notice";
import type { BagView } from "@/lib/bag/types";
import { formatPrice } from "@/lib/format/currency";

// Slide-in bag opened from the header Bag button and after Add to bag. The full bag lives at /bag.
export function BagDrawer() {
  const panel = useRef<HTMLElement>(null);
  const [bag, setBag] = useState<BagView | null>(null);
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const onToggle = (event: Event) => {
      if ((event as ToggleEvent).newState === "open") loadBag().then(setBag).catch(() => undefined);
      else setMessage(undefined);
    };
    const onBag = (event: Event) => {
      const detail = (event as CustomEvent<BagChanged>).detail;
      setBag(detail.bag);
      setMessage(detail.message);
      if (detail.open && !element.matches(":popover-open")) element.showPopover();
    };
    element.addEventListener("toggle", onToggle);
    window.addEventListener(bagChangedEvent, onBag);
    return () => {
      element.removeEventListener("toggle", onToggle);
      window.removeEventListener(bagChangedEvent, onBag);
    };
  }, []);

  const close = () => panel.current?.hidePopover();
  return (
    <aside ref={panel} className="sf-panel sf-bag-drawer" id="sf-bag-panel" popover="auto" aria-labelledby="sf-bag-title">
      <div className="sf-panel-head">
        <h2 id="sf-bag-title">Shopping bag{bag?.count ? ` (${bag.count})` : ""}</h2>
        <button type="button" className="sf-icon-button" popoverTarget="sf-bag-panel" popoverTargetAction="hide" aria-label="Close bag">
          <Icon name="close" />
        </button>
      </div>
      {message && <p className="sf-drawer-message" role="status"><Icon name="check" size={18} />{message}</p>}
      {!bag ? <p className="sf-drawer-loading" aria-busy="true">Loading your bag…</p>
        : bag.lines.length === 0 ? (
          <div className="sf-panel-empty">
            <Icon name="bag" size={44} />
            <p>Your bag is empty.</p>
            <Link href="/shop" className="sf-button" onClick={close}>Continue shopping</Link>
          </div>
        ) : <>
          <ul className="sf-drawer-lines">
            {bag.lines.map((line) => {
              const notice = bagLineNotice(line);
              return <li key={line.sku}>
                <span className="sf-line-photo">{line.image ? <img src={line.image} alt="" /> : <Icon name="gem" size={28} />}</span>
                <div>
                  <Link href={"/shop/" + line.productSlug} onClick={close}><strong>{line.name}</strong></Link>
                  <span className="sf-muted">Size {line.size} · Qty {line.quantity}</span>
                  {notice && <span className={"sf-line-notice sf-line-notice--" + line.status}>{notice}</span>}
                </div>
                <strong className="sf-line-price">{formatPrice(line.lineTotal)}</strong>
              </li>;
            })}
          </ul>
          <div className="sf-drawer-foot">
            <p className="sf-drawer-total"><span>Item total</span><strong>{formatPrice(bag.itemTotal)}</strong></p>
            <p className="sf-muted">Delivery fee is shown once we know your PIN code.</p>
            <Link href="/checkout" className="sf-button sf-button--block" aria-disabled={!bag.checkoutReady}
              onClick={(event) => { if (!bag.checkoutReady) event.preventDefault(); else close(); }}>
              <Icon name="lock" size={18} />Secure checkout
            </Link>
            {!bag.checkoutReady && <p className="sf-line-notice sf-line-notice--out_of_stock">Remove unavailable items to continue.</p>}
            <Link href="/bag" className="sf-button sf-button--outline sf-button--block" onClick={close}>View bag</Link>
          </div>
        </>}
    </aside>
  );
}
