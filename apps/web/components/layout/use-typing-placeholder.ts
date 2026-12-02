"use client";

import { useEffect, useRef, useState } from "react";

const phrases = ["Gold Chain", "Silver Ring", "Diamond Earrings", "Gold Bangles", "Jhumkas", "Nose Pin", "Solitaire Ring", "Pendant"]
  .map((term) => "Search for " + term);
export const staticSearchPlaceholder = "Search for rings, earrings, chains…";

/** Types and erases popular searches. Holds still while paused() is true and for people who prefer reduced motion. */
export function useTypingPlaceholder(paused?: () => boolean) {
  const [text, setText] = useState(staticSearchPlaceholder);
  // Kept in a ref so a new callback on each render does not restart the animation.
  const isPaused = useRef(paused);
  isPaused.current = paused;
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let phrase = 0, length = 0, deleting = false, timer = 0;
    const tick = () => {
      if (isPaused.current?.()) { timer = window.setTimeout(tick, 400); return; }
      const full = phrases[phrase];
      length += deleting ? -1 : 1;
      setText(full.slice(0, length) || " ");
      let delay = deleting ? 35 : 85;
      if (!deleting && length === full.length) { deleting = true; delay = 1600; }
      else if (deleting && length === 0) { deleting = false; phrase = (phrase + 1) % phrases.length; delay = 350; }
      timer = window.setTimeout(tick, delay);
    };
    timer = window.setTimeout(tick, 800);
    return () => window.clearTimeout(timer);
  }, []);
  return text;
}
