import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { trendingSearches } from "@/content/home-merchandising";

export function TrendingSearches() {
  return (
    <section className="sf-section sf-section--tint" aria-labelledby="sf-trending-title">
      <div className="sf-width sf-trending">
        <h2 id="sf-trending-title">Popular searches</h2>
        <ul>
          {trendingSearches.map((term) => (
            <li key={term}><Link href={`/shop?q=${encodeURIComponent(term)}#catalog-results`}><Icon name="search" size={15} />{term}</Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
