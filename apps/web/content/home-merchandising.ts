// Homepage photo sections: hero slides, metal tiles, banners and stories. Products, categories and collections on the
// homepage come from the catalog (lib/catalog/storefront.ts); each photo section names the category its button should open,
// and falls back to all jewellery when that category has no designs.
// Hero photos are from Unsplash; the others are openly licensed Wikimedia Commons images.
// All live in public/images/storefront/ and are credited on /credits.

export const storefrontImage = (name: string) => `/images/storefront/${name}.webp`;

export type HeroSlide = {
  image: string; alt: string; position: string;
  eyebrow: string; title: string; text: string; action: string; category: string;
};

export const heroSlides: readonly HeroSlide[] = [
  {
    image: "hero-layered-gold-necklaces", alt: "Layered gold necklaces, rings and a bracelet", position: "50% 38%",
    eyebrow: "The Heart Edit", title: "Love, set in gold", text: "Pendants and chains made to be worn close.",
    action: "Shop pendants", category: "pendants",
  },
  {
    image: "hero-pendant-black-blouse", alt: "Gold rings, a bracelet and a pendant against black clothing", position: "50% 42%",
    eyebrow: "Everyday Gold", title: "Bangles for every wrist", text: "Woven, plain and heritage designs in 22 kt gold.",
    action: "Shop bangles", category: "bangles",
  },
  {
    image: "hero-double-pendant-necklace", alt: "Two gold pendant necklaces worn together", position: "50% 55%",
    eyebrow: "Promise Rings", title: "Rings that keep a promise", text: "Solitaires, bands and engagement rings.",
    action: "Shop rings", category: "rings",
  },
];

export const metalTiles = {
  gold: { name: "Gold Jewellery", text: "22 kt and 18 kt BIS hallmarked", image: "bangle-woven" },
  silver: { name: "Silver Jewellery", text: "925 sterling, made to wear daily", image: "silver-ring-pearl" },
} as const;

export const heritageStory = { image: "necklace-fringe", alt: "A gold fringe necklace", category: "necklaces", action: "Shop necklaces" };

export const editorialBanners = [
  { image: "banner-ring-on-hand", alt: "A gold ring with small stones worn on the hand", position: "50% 50%", eyebrow: "Stackable", title: "Rings to wear together", category: "rings", action: "Shop rings" },
  { image: "banner-ruby-pendant", alt: "A gold pendant set with red stones", position: "0% 50%", eyebrow: "Colour Stones", title: "A touch of colour", category: "pendants", action: "Shop pendants" },
] as const;

export const everydayFeature = { image: "feature-paperclip-chain", alt: "A gold paperclip chain worn with an open white shirt", category: "chains", action: "Shop daily wear" };

export const trendingSearches = ["Jhumka", "Solitaire", "Gold chain", "Hoops", "Bangles", "Nose pin", "Pendant", "Silver ring"] as const;
