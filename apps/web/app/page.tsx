import { BudgetPicks } from "@/components/home/budget-picks";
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
      <MetalCollections />
      <StoryBanner />
      <BudgetPicks />
      <HeirloomGrid />
      <GiftingOccasions />
      <FaqSection />
    </main>
  );
}
