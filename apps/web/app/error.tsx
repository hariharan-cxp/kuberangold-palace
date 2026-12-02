"use client";

import { useEffect } from "react";
import { UnavailablePanel } from "@/components/layout/unavailable-panel";

/** Any page that fails (most often because the Palace API is off) shows a calm retry panel instead of an error screen. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <UnavailablePanel onRetry={reset} />;
}
