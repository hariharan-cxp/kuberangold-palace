// Storefront category navigation shared by the desktop bar and the mobile menu.

export const priceLinks = [
  ["Under ₹15,000", "under-15000"],
  ["₹15,000 – ₹30,000", "15000-30000"],
  ["₹30,000 and above", "30000-up"],
] as const;

export type MenuItem = { label: string; href: string; mega?: { title: string; base: string } };
export const navigation: readonly MenuItem[] = [
  { label: "All Jewellery", href: "/shop", mega: { title: "All jewellery", base: "/shop?" } },
  { label: "Gold", href: "/shop?metal=gold", mega: { title: "Gold jewellery", base: "/shop?metal=gold&" } },
  { label: "Diamond", href: "/shop?q=diamond" },
  { label: "Silver", href: "/shop?metal=silver", mega: { title: "Silver jewellery", base: "/shop?metal=silver&" } },
  { label: "Rings", href: "/shop?category=rings" },
  { label: "Earrings", href: "/shop?category=earrings" },
  { label: "Necklaces", href: "/shop?category=necklaces" },
  { label: "Bangles", href: "/shop?category=bangles" },
  { label: "Gifting", href: "/#gifting" },
];
