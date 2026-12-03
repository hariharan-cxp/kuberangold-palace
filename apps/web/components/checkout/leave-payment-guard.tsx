"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";

/** Dispatched before the page itself moves on (to the gateway, or to the payment's status), so the guard stays quiet. */
export const PAYMENT_LEAVING = "palace:payment-leaving";

/**
 * While an order is waiting for payment, asks before the customer leaves the payment page. Refresh, closing the tab or
 * typing an address gets the browser's own "Leave site?" prompt (browsers don't allow custom text there). Links inside
 * Palace open this dialog instead, which says the items stay reserved and where to finish paying later.
 */
export function LeavePaymentGuard({ orderNumber, reservedUntil }: { orderNumber: string; reservedUntil: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const allowed = useRef(false);
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    const allow = () => { allowed.current = true; };
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (allowed.current) return;
      event.preventDefault();
      event.returnValue = ""; // Older browsers need this to show the prompt.
    };
    const click = (event: MouseEvent) => {
      if (allowed.current || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download") || link.hasAttribute("data-payment-flow") || link.closest("dialog")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return; // Other sites get the browser prompt.
      event.preventDefault();
      event.stopPropagation();
      setTarget(url.pathname + url.search + url.hash);
    };
    window.addEventListener(PAYMENT_LEAVING, allow);
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", click, true); // Capture: before Next's Link handles the click.
    return () => {
      window.removeEventListener(PAYMENT_LEAVING, allow);
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", click, true);
    };
  }, []);

  useEffect(() => {
    if (target && !dialog.current?.open) dialog.current?.showModal();
  }, [target]);

  const stay = () => { dialog.current?.close(); setTarget(null); };
  const leave = () => {
    if (!target) return;
    allowed.current = true;
    dialog.current?.close();
    router.push(target);
  };
  const until = new Date(reservedUntil).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

  return <dialog ref={dialog} className="sf-leave-dialog" aria-labelledby="sf-leave-title" aria-describedby="sf-leave-text" onClose={() => setTarget(null)}>
    <span className="sf-leave-icon" aria-hidden="true"><Icon name="lock" size={22} /></span>
    <h2 id="sf-leave-title">Your payment isn&apos;t complete</h2>
    <p id="sf-leave-text">Order <strong>{orderNumber}</strong> is reserved for you until <strong>{until}</strong>. If you leave now, you can finish paying
      from <strong>My Orders</strong> before then; after that the items are released.</p>
    <div className="sf-leave-actions">
      <button type="button" className="sf-button" onClick={stay} autoFocus>Stay and complete payment</button>
      <button type="button" className="sf-button sf-button--outline" onClick={leave}>Leave this page</button>
    </div>
  </dialog>;
}
