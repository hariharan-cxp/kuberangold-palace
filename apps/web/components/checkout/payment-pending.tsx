"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** "Waiting for confirmation from your bank…": rechecks every 5 seconds for up to 10 minutes. */
export function PaymentPending({ gatewayUrl, wallet = false }: { gatewayUrl?: string; wallet?: boolean }) {
  const router = useRouter();
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => {
      if (Date.now() - started > 10 * 60 * 1000) { clearInterval(timer); setGaveUp(true); return; }
      router.refresh();
    }, 5000);
    return () => clearInterval(timer);
  }, [router]);
  return <div className="sf-pay-pending" role="status">
    {wallet ? (gaveUp ? <><strong>Still confirming with KuberanGold</strong>
      <p>Your items stay reserved. We&apos;ll update your order as soon as KuberanGold confirms; you don&apos;t need to pay again.</p></>
      : <><span className="sf-spinner" aria-hidden="true" /><strong>Confirming with KuberanGold…</strong>
        <p>We&apos;re checking your wallet payment. This page updates by itself; please don&apos;t pay again.</p></>)
    : gaveUp ? <><strong>Still waiting for your bank</strong>
      <p>Your items stay reserved while your bank confirms. We&apos;ll update your order as soon as it does; you don&apos;t need to pay again.</p></>
      : <><span className="sf-spinner" aria-hidden="true" /><strong>Waiting for confirmation from your bank…</strong>
        <p>Approve the payment request in your UPI app. This page updates by itself.</p></>}
    {gatewayUrl && !wallet && <a className="sf-text-button" href={gatewayUrl}>Open the test UPI app</a>}
  </div>;
}
