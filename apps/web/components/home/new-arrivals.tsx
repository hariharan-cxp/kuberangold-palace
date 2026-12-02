"use client";

import Link from "next/link";
import { useState } from "react";
import { ProductCard } from "@/components/product/product-card";
import { newArrivals, toCard } from "@/content/home-merchandising";

const tabs = ["All", "Rings", "Earrings", "Pendants"] as const;

export function NewArrivals() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("All");
  const shown = newArrivals.filter((item) => tab === "All" || item.category === tab);
  return (
    <section className="sf-section sf-width" aria-labelledby="sf-new-title">
      <header className="sf-heading">
        <p className="sf-eyebrow">Just in</p>
        <h2 id="sf-new-title">New Arrivals</h2>
        <p>Fresh designs, added this season.</p>
      </header>
      <div className="sf-tabs" role="tablist" aria-label="Filter new arrivals">
        {tabs.map((name) => (
          <button key={name} type="button" role="tab" aria-selected={tab === name} aria-controls="sf-new-grid"
            onClick={() => setTab(name)}>{name}</button>
        ))}
      </div>
      <div id="sf-new-grid" role="tabpanel" className="sf-grid sf-grid--5">
        {shown.map((item) => <ProductCard key={item.image} product={toCard(item)} />)}
      </div>
      <div className="sf-center"><Link href="/shop" className="sf-button sf-button--outline">View all jewellery</Link></div>
    </section>
  );
}
