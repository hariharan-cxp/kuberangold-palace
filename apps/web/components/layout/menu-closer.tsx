"use client";

import { useEffect } from "react";

/**
 * Pages change without a full reload, so anything opened over the page would stay open after a link in it is used. This
 * closes them in one place for the whole storefront:
 * - the desktop drop-downs (they open on hover and focus, and the pointer is still over them): shut until the pointer leaves;
 * - every popover panel (phone menu, search, bag, account, phone filters): hidden when a link in it is followed or a form
 *   in it is submitted. The filters panel stays open while options are picked, so several can be chosen.
 * The phone menu's expanded sections are folded again so it opens fresh next time.
 */
export function MenuCloser() {
  useEffect(() => {
    const closePanel = (from: Element) => {
      const panel = from.closest<HTMLElement>("[popover]");
      if (!panel?.matches(":popover-open")) return;
      panel.hidePopover();
      panel.querySelectorAll("details[open]").forEach((details) => details.removeAttribute("open"));
    };
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      const item = link.closest<HTMLElement>(".sf-has-mega");
      if (item) {
        item.dataset.closed = "";
        (document.activeElement as HTMLElement | null)?.blur();
        item.addEventListener("mouseleave", () => delete item.dataset.closed, { once: true });
      }
      closePanel(link);
    };
    const onSubmit = (event: SubmitEvent) => {
      const form = event.target as HTMLFormElement;
      if (form.id !== "palace-shop-filters") closePanel(form);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("submit", onSubmit); };
  }, []);
  return null;
}
