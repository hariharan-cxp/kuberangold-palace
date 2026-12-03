"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * "Your items are reserved for 14 min 32 sec". Refreshes the page when the hold ends so it shows the expired state.
 * serverNow is the database's time when the page was made; counting from it keeps the countdown right even when this
 * device's clock (or the database's) is off.
 */
export function HoldCountdown({ until, serverNow }: { until: string; serverNow: number }) {
  const router = useRouter();
  const [offset] = useState(() => serverNow - Date.now());
  const end = new Date(until).getTime() - offset;
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => {
      const ms = end - Date.now();
      setLeft(Math.max(0, ms));
      if (ms <= 0) { clearInterval(timer); setTimeout(() => router.refresh(), 1500); }
    };
    const timer = setInterval(tick, 1000);
    tick();
    return () => clearInterval(timer);
  }, [end, router]);
  if (left === null) return <span className="sf-hold">Your items are reserved</span>;
  const minutes = Math.floor(left / 60000), seconds = Math.floor((left % 60000) / 1000);
  return <span className="sf-hold" role="timer" aria-live="off" data-urgent={left < 120000 ? "true" : undefined}>
    {left === 0 ? "Your reservation has ended" : <>Your items are reserved for <strong>{minutes} min {String(seconds).padStart(2, "0")} sec</strong></>}
  </span>;
}
