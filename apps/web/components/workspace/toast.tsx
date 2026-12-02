"use client";

import { CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { useEffect, useState } from "react";

type ToastTone = "success" | "critical" | "info";
type ToastItem = { id: number; message: string; tone: ToastTone };
let nextId = 1;
let items: ToastItem[] = [];
const listeners = new Set<(items: ToastItem[]) => void>();
let lastShown = { message: "", at: 0 };

const publish = () => listeners.forEach((listener) => listener(items));

/** Shows a short confirmation ("Vendor saved") at the bottom of the screen for five seconds. */
export function toast(message: string, tone: ToastTone = "success") {
  const now = Date.now();
  if (lastShown.message === message && now - lastShown.at < 1500) return;
  lastShown = { message, at: now };
  const id = nextId++;
  items = [...items, { id, message, tone }];
  publish();
  window.setTimeout(() => dismiss(id), tone === "critical" ? 8000 : 5000);
}
function dismiss(id: number) {
  items = items.filter((item) => item.id !== id);
  publish();
}

export function Toaster() {
  const [list, setList] = useState<ToastItem[]>([]);
  useEffect(() => {
    listeners.add(setList);
    return () => { listeners.delete(setList); };
  }, []);
  return <ol className="ws-toasts" aria-live="polite" aria-label="Notifications">
    {list.map((item) => {
      const Icon = item.tone === "critical" ? TriangleAlert : item.tone === "info" ? Info : CircleCheck;
      return <li key={item.id} className="ws-toast" data-tone={item.tone} role={item.tone === "critical" ? "alert" : "status"}>
        <Icon aria-hidden /><p>{item.message}</p>
        <button type="button" onClick={() => dismiss(item.id)} aria-label="Dismiss"><X aria-hidden /></button>
      </li>;
    })}
  </ol>;
}

/**
 * Turns a one-off flag in the URL (for example ?saved=1 after a redirect) into a toast, then removes the flag so a reload or
 * a shared link doesn't repeat it.
 */
export function Flash({ message, tone = "success", clear }: { message?: string | null; tone?: ToastTone; clear: string[] }) {
  useEffect(() => {
    if (!message) return;
    toast(message, tone);
    const url = new URL(window.location.href);
    clear.forEach((key) => url.searchParams.delete(key));
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, [message, tone, clear]);
  return null;
}
