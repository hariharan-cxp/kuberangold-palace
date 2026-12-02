"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { storefrontImage, type HeroSlide } from "@/content/home-merchandising";

/** slides: the hero photos with each button already pointed at a category that has designs (see resolveLink). */
export function HeroCarousel({ slides: heroSlides }: { slides: (HeroSlide & { href: string })[] }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const count = heroSlides.length;
  const go = (index: number) => setActive((index + count) % count);
  const touchStart = useRef<number | null>(null);

  useEffect(() => {
    const section = root.current;
    if (!section) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    const schedule = () => {
      window.clearInterval(timer);
      if (motion.matches || document.hidden || section.matches(":hover, :focus-within")) return;
      timer = window.setInterval(() => setActive((index) => (index + 1) % count), 6000);
    };
    const events = ["mouseenter", "mouseleave", "focusin", "focusout"] as const;
    const later = () => window.setTimeout(schedule, 0);
    events.forEach((name) => section.addEventListener(name, later));
    document.addEventListener("visibilitychange", schedule);
    motion.addEventListener("change", schedule);
    schedule();
    return () => {
      window.clearInterval(timer);
      events.forEach((name) => section.removeEventListener(name, later));
      document.removeEventListener("visibilitychange", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, [count]);

  return (
    <section className="sf-hero" ref={root} aria-roledescription="carousel" aria-label="Featured collections"
      onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const distance = event.changedTouches[0].clientX - touchStart.current;
        touchStart.current = null;
        if (Math.abs(distance) > 40) go(active + (distance < 0 ? 1 : -1));
      }}>
      {heroSlides.map((slide, index) => (
        <div key={slide.image} className="sf-hero-slide" data-active={index === active} aria-hidden={index !== active}
          role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${count}`}>
          <img src={storefrontImage(slide.image)} alt={slide.alt} style={{ objectPosition: slide.position }}
            fetchPriority={index === 0 ? "high" : "low"} loading={index === 0 ? "eager" : "lazy"} />
          <div className="sf-width sf-hero-copy">
            <p className="sf-eyebrow">{slide.eyebrow}</p>
            {index === 0 ? <h1>{slide.title}</h1> : <h2>{slide.title}</h2>}
            <p>{slide.text}</p>
            <Link href={slide.href} className="sf-button sf-button--light" tabIndex={index === active ? 0 : -1}>{slide.action}</Link>
          </div>
        </div>
      ))}
      <button type="button" className="sf-hero-arrow sf-hero-arrow--prev" onClick={() => go(active - 1)} aria-label="Previous slide">
        <Icon name="chevronLeft" />
      </button>
      <button type="button" className="sf-hero-arrow sf-hero-arrow--next" onClick={() => go(active + 1)} aria-label="Next slide">
        <Icon name="chevronRight" />
      </button>
      <div className="sf-hero-dots">
        {heroSlides.map((slide, index) => (
          <button key={slide.image} type="button" aria-label={`Show slide ${index + 1}`} aria-current={index === active}
            onClick={() => go(index)} />
        ))}
      </div>
    </section>
  );
}
