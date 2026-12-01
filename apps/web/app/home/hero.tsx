"use client";

import { useEffect, useRef, useState } from "react";
import { collection, heroSlides, media } from "./content";
import styles from "./home.module.css";

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [title, description, action, query] = heroSlides[active];

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const section = root.current;
    if (!section) return;
    let timer: number | undefined;

    function schedule() {
      window.clearInterval(timer);
      if (motion.matches || document.hidden || section?.matches(":focus-within")) return;
      timer = window.setInterval(() => {
        setActive(index => (index + 1) % heroSlides.length);
      }, 6000);
    }

    function onFocusOut(event: FocusEvent) {
      if (!section?.contains(event.relatedTarget as Node | null)) {
        window.clearTimeout(focusTimer);
        focusTimer = window.setTimeout(schedule, 0);
      }
    }

    let focusTimer: number | undefined;
    schedule();
    section.addEventListener("focusin", schedule);
    section.addEventListener("focusout", onFocusOut);
    document.addEventListener("visibilitychange", schedule);
    motion.addEventListener("change", schedule);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(focusTimer);
      section.removeEventListener("focusin", schedule);
      section.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("visibilitychange", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <section className={styles.hero} ref={root} aria-label="Featured collection">
      {heroSlides.map(([name, , , , image, alt, position], index) => (
        <img key={name} className={styles.heroMedia} data-active={index === active}
          src={media(image)} alt={alt} aria-hidden={index !== active}
          style={{ objectPosition: position }} fetchPriority={index === 0 ? "high" : "low"} />
      ))}
      <div className={styles.heroCopy}>
        <h1>{title}</h1>
        <p>{description}</p>
        <a className={styles.cta} href={collection(query)}>{action}</a>
      </div>
    </section>
  );
}
