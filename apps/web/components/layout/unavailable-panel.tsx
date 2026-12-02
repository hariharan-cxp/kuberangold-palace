"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";

/**
 * Shown instead of an error page when something needs the Palace API and it can't be reached: a short message, Retry,
 * and a way back to browsing (which keeps working from the saved catalog).
 */
export function UnavailablePanel({ title = "This is unavailable for a moment", onRetry }: { title?: string; onRetry?: () => void }) {
  return <main className="sf-main sf-width sf-message sf-unavailable">
    <span className="sf-unavailable-icon"><Icon name="help" size={28} /></span>
    <h1>{title}</h1>
    <p>We can&rsquo;t reach Kuberangold Palace right now. Please try again shortly.</p>
    <div className="sf-unavailable-actions">
      <button type="button" className="sf-button" onClick={onRetry ?? (() => window.location.reload())}>Retry</button>
      <Link href="/shop" className="sf-button sf-button--outline">Browse jewellery</Link>
    </div>
  </main>;
}
