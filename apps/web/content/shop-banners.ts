// Photo banners shown above shop listings. The first match on category wins.

export type ShopBanner = { image: string; alt: string; position: string };

const standard: ShopBanner = { image: "banner-ginkgo-pendant", alt: "Gold rings and a ginkgo pendant worn with a black top", position: "50% 38%" };

const byCategory: Record<string, ShopBanner> = {
  rings: { image: "banner-ring-on-hand", alt: "A gold ring with small stones worn on the hand", position: "50% 50%" },
  pendants: { image: "banner-ruby-pendant", alt: "A gold pendant set with red stones", position: "50% 50%" },
  necklaces: { image: "banner-ruby-pendant", alt: "A gold pendant set with red stones", position: "50% 50%" },
};

export function shopBanner(category: string): ShopBanner {
  return byCategory[category] ?? standard;
}
