"use client";

import Image from "next/image";
import { useState } from "react";

const campaigns = [
  { title: "Everyday gold", copy: "Polished bands and warm gold for the pieces you wear on repeat.", image: "/palace/jos/poster-v2.avif", query: "Gold" },
  { title: "Dress for the occasion", copy: "Lotus details and sculptural shapes for celebrations.", image: "/storefront-reference/demifine-v3.jpeg", query: "Earrings" },
  { title: "The silver edit", copy: "A cooler palette of textured bands and delicate pendants.", image: "/storefront-reference/loveofsilver1.jpeg", query: "Silver" },
] as const;

export function CampaignCarousel() {
  const [active, setActive] = useState(0);
  const campaign = campaigns[active];

  function step(direction: number) {
    setActive(index => (index + direction + campaigns.length) % campaigns.length);
  }

  return (
    <section className="campaign-carousel page-width" aria-label="Featured jewellery collections">
      <div className={`campaign-slide campaign-slide--${active}`}>
        {active === 0 ? (
          <picture className="campaign-poster" aria-hidden="true">
            <source media="(max-width: 720px)" srcSet="/storefront-reference/poster-res-v2.avif" />
            {/* eslint-disable-next-line @next/next/no-img-element -- Select the original mobile crop with picture. */}
            <img src={campaign.image} alt="" fetchPriority="high" />
          </picture>
        ) : (
          <Image key={campaign.image} src={campaign.image} alt="" fill sizes="100vw" />
        )}
        <div className="campaign-slide-copy" aria-live="polite">
          <p className="eyebrow">Kuberangold Palace</p>
          <h1>{campaign.title}</h1>
          <p>{campaign.copy}</p>
          <a className="palace-button" href={`/collections?q=${campaign.query}#collection`}>Explore the edit <span aria-hidden="true">→</span></a>
        </div>
      </div>
      <div className="campaign-controls" role="group" aria-label="Campaign controls">
        <button type="button" onClick={() => step(-1)} aria-label="Previous campaign">←</button>
        {campaigns.map((slide, index) => (
          <button className="campaign-dot" key={slide.title} type="button" onClick={() => setActive(index)}
            aria-pressed={index === active} aria-label={slide.title} />
        ))}
        <button type="button" onClick={() => step(1)} aria-label="Next campaign">→</button>
      </div>
    </section>
  );
}
