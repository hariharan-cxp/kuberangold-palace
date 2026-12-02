"use client";

import { Icon } from "@/components/ui/icon";
import { useTypingPlaceholder } from "@/components/layout/use-typing-placeholder";

// Header search on wide screens: looks like a search field and opens the search overlay.
export function SearchTrigger() {
  const text = useTypingPlaceholder();
  return (
    <button type="button" className="sf-search-trigger" popoverTarget="sf-search-overlay" aria-label="Search jewellery">
      <Icon name="search" size={20} /><span aria-hidden="true">{text}</span>
    </button>
  );
}
