import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import type { MegaMenu as MegaMenuContent } from "@/lib/catalog/navigation";

// Drop-down under a category in the desktop bar. Opens on hover or keyboard focus. Category photos can be product photos
// from the catalog, so they use a plain <img> rather than next/image.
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
                  <img src={item.image} alt="" width={56} height={56} loading="lazy" />
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="sf-mega-title">Collections</p>
          {menu.collections.length
            ? <ul className="sf-mega-links">
                {menu.collections.map((item) => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}
                <li><Link href="/collections" className="sf-mega-all">All collections <Icon name="chevronRight" size={14} /></Link></li>
              </ul>
            : <p className="sf-mega-empty">New collections are coming soon.</p>}
        </div>
        <div>
          <p className="sf-mega-title">By price</p>
          <ul className="sf-mega-links">
            {menu.prices.map((item) => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}
            <li><Link href={href} className="sf-mega-all">View all {label.toLowerCase()} <Icon name="chevronRight" size={14} /></Link></li>
          </ul>
        </div>
        <Link href={menu.feature.href} className="sf-mega-feature">
          <img src={menu.feature.image} alt="" width={520} height={340} loading="lazy" />
          <span className="sf-mega-feature-copy">
            <strong>{menu.feature.title}</strong>
            <span>{menu.feature.text} <Icon name="chevronRight" size={14} /></span>
          </span>
        </Link>
      </div>
    </div>
  );
}
