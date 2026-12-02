import { Hero } from "./home/hero";
import { NewArrivals } from "./home/new-arrivals";
import { AboutAndFaq, BudgetRail, CategoryCircles, Gifting, HeritageGrid, MetalTiles, StoryBanner } from "./home/sections";

export default function Home() {
  return (
    <main className="sf-main">
      <Hero />
      <CategoryCircles />
      <NewArrivals />
      <MetalTiles />
      <StoryBanner />
      <BudgetRail />
      <HeritageGrid />
      <Gifting />
      <AboutAndFaq />
    </main>
  );
}
