"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";

export function ProductCarousel({ children, label }: { children: ReactNode; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const measure = () => setEdges({
      start: element.scrollLeft <= 1,
      end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 1,
    });
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", measure);
    };
  }, []);

  function step(direction: number) {
    const element = track.current;
    if (!element) return;
    element.scrollBy({
      left: direction * element.clientWidth * 0.8,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <div className="sf-rail">
      <button type="button" className="sf-rail-arrow sf-rail-arrow--prev" disabled={edges.start} onClick={() => step(-1)} aria-label={`Previous ${label}`}>
        <Icon name="chevronLeft" size={20} />
      </button>
      <div ref={track} className="sf-rail-track" role="group" aria-label={label} tabIndex={0}>{children}</div>
      <button type="button" className="sf-rail-arrow sf-rail-arrow--next" disabled={edges.end} onClick={() => step(1)} aria-label={`Next ${label}`}>
        <Icon name="chevronRight" size={20} />
      </button>
    </div>
  );
}
