import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { storefrontImage } from "@/content/home-merchandising";
import type { MegaMenu as MegaMenuContent } from "@/content/navigation";

// Drop-down under a category in the desktop bar. Opens on hover or keyboard focus.
export function MegaMenu({ label, href, menu }: { label: string; href: string; menu: MegaMenuContent }) {
  return (
    <div className="sf-mega">
      <div className="sf-width sf-mega-grid">
        <div>
          <p className="sf-mega-title">By category</p>
          <ul className="sf-mega-categories">
            {menu.categories.map((item) => (
              <li key={item.label}>
                <Link href={item.href}>
                  <Image src={storefrontImage(item.image)} alt="" width={56} height={56} />
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="sf-mega-title">Occasion</p>
          <ul className="sf-mega-occasions">
            {menu.occasions.map((item) => (
              <li key={item.label}><Link href={item.href}><span><Icon name={item.icon} size={22} /></span>{item.label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="sf-mega-title">By price</p>
          <ul className="sf-mega-links">
            {menu.prices.map((item) => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}
            <li><Link href={href} className="sf-mega-all">View all {label.toLowerCase()} <Icon name="chevronRight" size={14} /></Link></li>
          </ul>
        </div>
        <Link href={menu.feature.href} className="sf-mega-feature">
          <Image src={storefrontImage(menu.feature.image)} alt="" width={520} height={340} />
          <span className="sf-mega-feature-copy">
            <strong>{menu.feature.title}</strong>
            <span>{menu.feature.text} <Icon name="chevronRight" size={14} /></span>
          </span>
        </Link>
      </div>
    </div>
  );
}
