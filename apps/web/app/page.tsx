import { BudgetPicks } from "@/components/home/budget-picks";
import { EditorialBanners } from "@/components/home/editorial-banners";
import { EverydayFeature } from "@/components/home/everyday-feature";
import { ShopByBudget } from "@/components/home/shop-by-budget";
import { TrendingSearches } from "@/components/home/trending-searches";
import { CategoryShowcase } from "@/components/home/category-showcase";
import { FaqSection } from "@/components/home/faq-section";
import { GiftingOccasions } from "@/components/home/gifting-occasions";
import { HeirloomGrid } from "@/components/home/heirloom-grid";
import { HeroCarousel } from "@/components/home/hero-carousel";
import { MetalCollections } from "@/components/home/metal-collections";
import { NewArrivals } from "@/components/home/new-arrivals";
import { StoryBanner } from "@/components/home/story-banner";

export default function HomePage() {
  return (
    <main className="sf-main">
      <HeroCarousel />
      <CategoryShowcase />
      <NewArrivals />
      <EditorialBanners />
      <MetalCollections />
      <ShopByBudget />
      <StoryBanner />
      <BudgetPicks />
      <EverydayFeature />
      <HeirloomGrid />
      <GiftingOccasions />
      <TrendingSearches />
      <FaqSection />
    </main>
  );
}
