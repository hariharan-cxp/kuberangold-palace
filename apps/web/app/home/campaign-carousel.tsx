"use client";

import { useState } from "react";
import { collection, media } from "./content";
import styles from "./home.module.css";

const campaigns = ["", "", "Gold", "Gold", "", "", "Gold", ""] as const;
const offsets = [-2, -1, 0, 1, 2];

export function CampaignCarousel() {
  const [active, setActive] = useState(2);

  function step(direction: number) {
    setActive(index => (index + direction + campaigns.length) % campaigns.length);
  }

  return (
    <section aria-labelledby="spotlight-title">
      <header className={styles.spotlightHeading}>
        <p>CURATED BRANDS TEST</p>
        <h2 id="spotlight-title">Explore Signature Collections You'll Love</h2>
      </header>
      <div className={styles.spotlight}>
        <button type="button" onClick={() => step(-1)} aria-label="Previous spotlight slide">‹</button>
        <div className={styles.spotlightCards} aria-live="polite">
          {offsets.map(offset => {
            const index = (active + offset + campaigns.length) % campaigns.length;
            return (
              <a key={offset} href={collection(campaigns[index])} data-offset={offset}>
                <img src={media(`spot-${index + 1}-v2.jpeg`)} width={420} height={650}
                  alt={`Explore spotlight collection ${index + 1}`} loading="lazy" />
              </a>
            );
          })}
        </div>
        <button type="button" onClick={() => step(1)} aria-label="Next spotlight slide">›</button>
      </div>
    </section>
  );
}
