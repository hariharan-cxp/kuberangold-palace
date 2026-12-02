import { CategoryShowcase } from "@/components/home/category-showcase";
import { CollectionRow } from "@/components/home/collection-row";
import { EditorialBanners } from "@/components/home/editorial-banners";
import { EverydayFeature } from "@/components/home/everyday-feature";
import { FaqSection } from "@/components/home/faq-section";
import { GiftingOccasions } from "@/components/home/gifting-occasions";
import { HeroCarousel } from "@/components/home/hero-carousel";
import { MetalCollections } from "@/components/home/metal-collections";
import { ShopByBudget } from "@/components/home/shop-by-budget";
import { StoryBanner } from "@/components/home/story-banner";
import { TrendingSearches } from "@/components/home/trending-searches";
import { heroSlides } from "@/content/home-merchandising";
import { resolveLink, storefrontSummary } from "@/lib/catalog/storefront";

// The homepage reads the catalog on every request so staff changes show at once (and the saved copy when the API is off).
export const dynamic = "force-dynamic";

/**
 * Photo sections are fixed; categories, products and collections come from the catalog. Collections staff mark
 * "Show on homepage" become product rows, spread through the page in their homepage order.
 */
export default async function HomePage() {
  const { summary } = await storefrontSummary();
  const [first, second, ...rest] = summary.homepage;
  const slides = heroSlides.map((slide) => ({ ...slide, ...resolveLink(summary, slide.category, slide.action) }));
  return (
    <main className="sf-main">
      <HeroCarousel slides={slides} />
      <CategoryShowcase categories={summary.categories} />
      {first && <CollectionRow row={first} />}
      <EditorialBanners summary={summary} />
      <MetalCollections metals={summary.metals} collections={summary.collections} />
      <ShopByBudget summary={summary} />
      <StoryBanner summary={summary} />
      {second && <CollectionRow row={second} tint />}
      <EverydayFeature summary={summary} />
      {rest.map((row, index) => <CollectionRow key={row.slug} row={row} tint={index % 2 === 1} />)}
      <GiftingOccasions summary={summary} />
      <TrendingSearches summary={summary} />
      <FaqSection />
    </main>
  );
}
