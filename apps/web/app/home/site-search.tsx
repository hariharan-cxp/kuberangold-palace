"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";

const destinations = [
  [/\bchains?\b/, "chains"],
  [/\bnose\s?pins?\b/, "nosepins"],
  [/\bnecklaces?\b/, "necklaces"],
  [/\bearrings?\b/, "earrings"],
  [/\brings?\b/, "rings"],
  [/\bbangles?\b/, "bangles"],
  [/\bpendants?\b/, "pendants"],
  [/\bsilver\b/, "silver-jewellery"],
  [/\bgold\b/, "gold-jewellery"],
  [/\b(jewellery|jewelry)\b/, "collections"],
] as const;

export function SiteSearch() {
  const [message, setMessage] = useState("");

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("q")).trim().toLowerCase();
    const destination = destinations.find(([pattern]) => pattern.test(query))?.[1];

    if (!destination) {
      setMessage(query ? "No matching section. Try rings, earrings, gold or silver." : "Enter a jewellery category.");
      return;
    }

    setMessage("");
    const section = document.getElementById(destination);
    if (!section) return;
    window.location.hash = destination;
    section.setAttribute("tabindex", "-1");
    section.focus({ preventScroll: true });
    section.scrollIntoView();
  }

  return (
    <form className="site-search" role="search" onSubmit={search}>
      <label className="visually-hidden" htmlFor="palace-search">Search jewellery</label>
      <input id="palace-search" name="q" type="search" placeholder="Search rings, earrings, pendants…"
        maxLength={80} onChange={() => setMessage("")} />
      <button type="submit" aria-label="Search">
        <Image src="/storefront-reference/search.svg" alt="" width={20} height={20} />
      </button>
      <div className="site-search-message" role="status">{message}</div>
    </form>
  );
}
