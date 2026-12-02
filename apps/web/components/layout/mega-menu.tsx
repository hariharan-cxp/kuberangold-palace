import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { menuFeature, shopCategories, storefrontImage } from "@/content/home-merchandising";
import { priceLinks } from "@/content/navigation";

export function MegaMenu({ title, base }: { title: string; base: string }) {
  return (
    <div className="sf-mega">
      <div className="sf-width sf-mega-grid">
        <div>
          <p className="sf-mega-title">Shop by category</p>
          <ul className="sf-mega-categories">
            {shopCategories.map((category) => (
              <li key={category.slug}>
                <Link href={`${base}category=${category.slug}`}>
                  <Image src={storefrontImage(category.image)} alt="" width={56} height={56} />
                  <span>{category.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="sf-mega-title">Shop by price</p>
          <ul className="sf-mega-links">
            {priceLinks.map(([label, value]) => <li key={value}><Link href={`${base}price=${value}`}>{label}</Link></li>)}
          </ul>
          <p className="sf-mega-title">Explore</p>
          <ul className="sf-mega-links">
            <li><Link href={base.replace(/[?&]$/, "")}>View all {title.toLowerCase()}</Link></li>
            <li><Link href="/shop?sort=low">Lightweight picks</Link></li>
            <li><Link href="/#gifting">Gifts by occasion</Link></li>
          </ul>
        </div>
        <Link href={menuFeature.href} className="sf-mega-feature">
          <Image src={storefrontImage(menuFeature.image)} alt="" width={420} height={280} />
          <strong>{menuFeature.title}</strong>
          <span>{menuFeature.text} <Icon name="chevronRight" size={14} /></span>
        </Link>
      </div>
    </div>
  );
}
