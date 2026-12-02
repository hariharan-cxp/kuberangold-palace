import { formatWholeRupees } from "@/lib/format/currency";

// Homepage merchandising: hero slides, category and metal tiles, and sample product rails.
// Hero photos are from Unsplash; tile and product photos are openly licensed Wikimedia Commons images.
// All live in public/images/storefront/ and are credited on /credits.
// Each photo is assigned to exactly one homepage slot so none repeats.

export const storefrontImage = (name: string) => `/images/storefront/${name}.webp`;

export type HeroSlide = {
  image: string; alt: string; position: string;
  eyebrow: string; title: string; text: string; action: string; href: string;
};

export const heroSlides: readonly HeroSlide[] = [
  {
    image: "hero-layered-gold-necklaces", alt: "Layered gold necklaces, rings and a bracelet", position: "50% 38%",
    eyebrow: "The Heart Edit", title: "Love, set in gold", text: "Pendants and chains made to be worn close.",
    action: "Shop pendants", href: "/shop?category=pendants",
  },
  {
    image: "hero-pendant-black-blouse", alt: "Gold rings, a bracelet and a pendant against black clothing", position: "50% 42%",
    eyebrow: "Everyday Gold", title: "Bangles for every wrist", text: "Woven, plain and heritage designs in 22 kt gold.",
    action: "Shop bangles", href: "/shop?category=bangles",
  },
  {
    image: "hero-double-pendant-necklace", alt: "Two gold pendant necklaces worn together", position: "50% 55%",
    eyebrow: "Promise Rings", title: "Rings that keep a promise", text: "Solitaires, bands and engagement rings.",
    action: "Shop rings", href: "/shop?category=rings",
  },
];

export const shopCategories = [
  { name: "Rings", slug: "rings", image: "ring-classic-solitaire" },
  { name: "Earrings", slug: "earrings", image: "earrings-white-gold-bezel" },
  { name: "Necklaces", slug: "necklaces", image: "necklace-gemstone-strand" },
  { name: "Chains", slug: "chains", image: "chain-rope" },
  { name: "Pendants", slug: "pendants", image: "pendant-diamond-swirl" },
  { name: "Bangles", slug: "bangles", image: "bangles-916-stack" },
  { name: "Nose Pins", slug: "nose-pins", image: "nosepin-jhumka-ring" },
] as const;

export const metalCollections = [
  { name: "Gold Jewellery", text: "22 kt and 18 kt BIS hallmarked", href: "/shop?metal=gold", image: "bangle-woven" },
  { name: "Diamond Jewellery", text: "Certified natural diamonds", href: "/shop?category=rings", image: "ring-vintage-diamond" },
  { name: "Silver Jewellery", text: "925 sterling, made to wear daily", href: "/shop?metal=silver", image: "silver-ring-pearl" },
] as const;

export const menuFeature = { image: "silver-ring-opal", title: "The Silver Edit", text: "Sterling pieces for every day", href: "/shop?metal=silver" };
export const heritageStory = { image: "necklace-fringe", alt: "A gold fringe necklace" };

export const editorialBanners = [
  { image: "banner-ring-on-hand", alt: "A gold ring with small stones worn on the hand", position: "50% 50%", eyebrow: "Stackable", title: "Rings to wear together", href: "/shop?category=rings", action: "Shop rings" },
  { image: "banner-ruby-pendant", alt: "A gold pendant set with red stones", position: "0% 50%", eyebrow: "Colour Stones", title: "A touch of colour", href: "/shop?category=pendants", action: "Shop pendants" },
] as const;

export const everydayFeature = { image: "feature-paperclip-chain", alt: "A gold paperclip chain worn with an open white shirt" };

export const trendingSearches = ["Jhumka", "Solitaire", "Gold chain", "Hoops", "Bangles", "Nose pin", "Pendant", "Silver ring"] as const;

export type SampleProduct = {
  name: string; image: string; category: string; price: number; mrp?: number; tag?: "New" | "Bestseller";
};

const product = (name: string, image: string, category: string, price: number, mrp?: number, tag?: SampleProduct["tag"]): SampleProduct =>
  ({ name, image, category, price, mrp, tag });

// Synthetic names and prices for local review. These are not catalog products.
export const newArrivals: readonly SampleProduct[] = [
  product("Aster Pear Solitaire Ring", "ring-pear-solitaire", "Rings", 64_850, undefined, "New"),
  product("Verdant Trilogy Ring", "ring-green-sapphire-trilogy", "Rings", 58_420, 61_900, "New"),
  product("Kyanite Drop Earrings", "earrings-kyanite-drops", "Earrings", 38_760, undefined, "New"),
  product("Honeybee Coin Pendant", "pendant-bee-coin", "Pendants", 27_340, undefined, "New"),
  product("Teal Kite Engagement Ring", "ring-teal-kite", "Rings", 71_200, 76_480, "New"),
  product("Kangra Jhumka Earrings", "earrings-kangra-jhumka", "Earrings", 46_990, undefined, "Bestseller"),
  product("Opal Halo Pendant", "pendant-opal-halo", "Pendants", 89_500, 94_300),
  product("Rainbow Chevron Ring", "ring-rainbow-chevron", "Rings", 42_180, undefined, "Bestseller"),
  product("Disc Drop Earrings", "earrings-disc-drops", "Earrings", 33_640, 35_900),
  product("Long Opal Pendant", "pendant-opal-long", "Pendants", 76_250),
];

export const budgetPicks: readonly SampleProduct[] = [
  product("Garnet Band Ring", "ring-garnet-band", "Rings", 18_420, 19_960),
  product("Ruby Solitaire Ring", "ring-ruby-solitaire", "Rings", 21_760),
  product("Twist Diamond Ring", "ring-twist-diamond", "Rings", 24_380, 26_100, "Bestseller"),
  product("Orange Pearl Pendant", "pendant-orange-pearl", "Pendants", 22_950),
  product("Spiral Wrap Bracelet", "bracelet-spiral", "Bracelets", 19_870, 21_400),
  product("Rose Solitaire Ring", "ring-rose-solitaire", "Rings", 23_640),
  product("Domed Black Diamond Ring", "ring-domed-black-diamond", "Rings", 24_990, 27_250),
  product("Emerald Cocktail Ring", "ring-emerald-cocktail", "Rings", 23_180),
  product("Silver Garnet Ring", "silver-ring-garnet", "Silver", 6_480, 7_200),
];

export const heirloomPieces: readonly SampleProduct[] = [
  product("Enamel Link Necklace", "necklace-enamel-link", "Necklaces", 1_48_600, 1_56_900),
  product("Bead Collar Necklace", "necklace-bead-collar", "Necklaces", 1_12_400),
  product("Heritage Kada Bangle", "bangle-heritage", "Bangles", 96_750, 1_02_300),
  product("Blue Sapphire Oval Ring", "ring-blue-sapphire-oval", "Rings", 82_300),
  product("Crystal Teal Sapphire Ring", "ring-teal-sapphire-crystal", "Rings", 68_900),
  product("White Gold Halo Ring", "ring-halo-white-gold", "Rings", 74_650, 79_100),
];


export const toCard = (item: SampleProduct) => ({
  href: `/shop?category=${item.category.toLowerCase().replace(" ", "-")}`,
  name: item.name, image: storefrontImage(item.image), price: formatWholeRupees(item.price),
  mrp: item.mrp ? formatWholeRupees(item.mrp) : undefined, tag: item.tag,
});
