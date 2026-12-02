import type { IconName } from "@/components/ui/icon";

// Storefront category navigation shared by the desktop bar, its drop-down menus and the mobile menu.
// Each drop-down has its own categories, occasions, price links and feature photo.

export const priceLinks = [
  ["Under ₹15,000", "under-15000"],
  ["₹15,000 – ₹30,000", "15000-30000"],
  ["₹30,000 and above", "30000-up"],
] as const;

export type MenuLink = { label: string; href: string };
export type MegaMenu = {
  categories: readonly (MenuLink & { image: string })[];
  occasions: readonly (MenuLink & { icon: IconName })[];
  prices: readonly MenuLink[];
  feature: { image: string; title: string; text: string; href: string };
};
export type MenuItem = { label: string; href: string; mega?: MegaMenu };

const pricesFor = (base: string) => priceLinks.map(([label, value]) => ({ label, href: `${base}price=${value}` }));

const allJewellery: MegaMenu = {
  categories: [
    { label: "Rings", href: "/shop?category=rings", image: "ring-classic-solitaire" },
    { label: "Earrings", href: "/shop?category=earrings", image: "earrings-white-gold-bezel" },
    { label: "Necklaces", href: "/shop?category=necklaces", image: "necklace-gemstone-strand" },
    { label: "Chains", href: "/shop?category=chains", image: "chain-rope" },
    { label: "Pendants", href: "/shop?category=pendants", image: "pendant-diamond-swirl" },
    { label: "Bangles", href: "/shop?category=bangles", image: "bangles-916-stack" },
    { label: "Nose Pins", href: "/shop?category=nose-pins", image: "nosepin-jhumka-ring" },
  ],
  occasions: [
    { label: "Wedding", href: "/shop?category=necklaces", icon: "gem" },
    { label: "Engagement", href: "/shop?category=rings", icon: "heart" },
    { label: "Gifting", href: "/#gifting", icon: "gift" },
    { label: "Daily Wear", href: "/shop?category=chains", icon: "home" },
  ],
  prices: pricesFor("/shop?"),
  feature: { image: "banner-ruby-pendant", title: "A Touch of Colour", text: "Pendants set with coloured stones", href: "/shop?category=pendants" },
};

const goldJewellery: MegaMenu = {
  categories: [
    { label: "Rings", href: "/shop?metal=gold&category=rings", image: "ring-garnet-band" },
    { label: "Earrings", href: "/shop?metal=gold&category=earrings", image: "earrings-kangra-jhumka" },
    { label: "Necklaces", href: "/shop?metal=gold&category=necklaces", image: "necklace-bead-collar" },
    { label: "Chains", href: "/shop?metal=gold&category=chains", image: "chain-rope" },
    { label: "Pendants", href: "/shop?metal=gold&category=pendants", image: "pendant-bee-coin" },
    { label: "Bangles", href: "/shop?metal=gold&category=bangles", image: "bangle-heritage" },
    { label: "Nose Pins", href: "/shop?metal=gold&category=nose-pins", image: "nosepin-jhumka-ring" },
  ],
  occasions: [
    { label: "Wedding", href: "/shop?metal=gold&category=necklaces", icon: "gem" },
    { label: "Festive", href: "/shop?metal=gold&category=bangles", icon: "gift" },
    { label: "Daily Wear", href: "/shop?metal=gold&category=chains", icon: "home" },
  ],
  prices: pricesFor("/shop?metal=gold&"),
  feature: { image: "hero-layered-gold-necklaces", title: "Layered Gold", text: "Necklaces, rings and bracelets to stack", href: "/shop?metal=gold" },
};

const diamondJewellery: MegaMenu = {
  categories: [
    { label: "Rings", href: "/shop?q=diamond&category=rings", image: "ring-twist-diamond" },
    { label: "Earrings", href: "/shop?q=diamond&category=earrings", image: "earrings-white-gold-bezel" },
    { label: "Pendants", href: "/shop?q=diamond&category=pendants", image: "pendant-opal-halo" },
    { label: "Necklaces", href: "/shop?q=diamond&category=necklaces", image: "necklace-gemstone-strand" },
  ],
  occasions: [
    { label: "Engagement", href: "/shop?q=diamond&category=rings", icon: "heart" },
    { label: "Anniversary", href: "/shop?q=diamond&category=pendants", icon: "gem" },
    { label: "Gifting", href: "/shop?q=diamond&category=earrings", icon: "gift" },
  ],
  prices: pricesFor("/shop?q=diamond&"),
  feature: { image: "banner-ring-on-hand", title: "Rings That Sparkle", text: "Solitaires and diamond bands", href: "/shop?q=diamond&category=rings" },
};

const silverJewellery: MegaMenu = {
  categories: [
    { label: "Rings", href: "/shop?metal=silver&category=rings", image: "silver-ring-pearl" },
    { label: "Earrings", href: "/shop?metal=silver&category=earrings", image: "earrings-kyanite-drops" },
    { label: "Pendants", href: "/shop?metal=silver&category=pendants", image: "pendant-orange-pearl" },
    { label: "Chains", href: "/shop?metal=silver&category=chains", image: "necklace-enamel-link" },
  ],
  occasions: [
    { label: "Daily Wear", href: "/shop?metal=silver", icon: "home" },
    { label: "Office Wear", href: "/shop?metal=silver&category=rings", icon: "certificate" },
    { label: "Gifting", href: "/shop?metal=silver&category=pendants", icon: "gift" },
  ],
  prices: pricesFor("/shop?metal=silver&"),
  feature: { image: "silver-ring-opal", title: "The Silver Edit", text: "Sterling pieces for every day", href: "/shop?metal=silver" },
};

export const navigation: readonly MenuItem[] = [
  { label: "All Jewellery", href: "/shop", mega: allJewellery },
  { label: "Gold Jewellery", href: "/shop?metal=gold", mega: goldJewellery },
  { label: "Diamond Jewellery", href: "/shop?q=diamond", mega: diamondJewellery },
  { label: "Silver Jewellery", href: "/shop?metal=silver", mega: silverJewellery },
  { label: "Rings", href: "/shop?category=rings" },
  { label: "Earrings", href: "/shop?category=earrings" },
  { label: "Necklaces", href: "/shop?category=necklaces" },
  { label: "Gifting", href: "/#gifting" },
];
