import Image from "next/image";
import Link from "next/link";
import { MegaMenu } from "@/components/layout/mega-menu";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { SearchOverlay } from "@/components/layout/search-overlay";
import { SearchTrigger } from "@/components/layout/search-trigger";
import { ShoppingActions } from "@/components/layout/shopping-actions";
import { Icon } from "@/components/ui/icon";
import { navigation } from "@/content/navigation";
import { serviceHighlights } from "@/content/service-highlights";

export function SiteHeader() {
  return (
    <>
      <header className="sf-header">
        <div className="sf-width sf-masthead">
          <div className="sf-masthead-start">
            <button type="button" className="sf-icon-button sf-menu-button" popoverTarget="sf-drawer" aria-label="Open menu">
              <Icon name="menu" />
            </button>
            <button type="button" className="sf-icon-button sf-search-toggle" popoverTarget="sf-search-overlay" aria-label="Search">
              <Icon name="search" />
            </button>
            <Link href="/" className="sf-logo" aria-label="Kuberangold Palace home">
              <Image src="/brand/header-footer/header-full-640w.png" alt="Kuberangold Palace"
                width={640} height={115} sizes="(max-width: 760px) 140px, 220px" preload />
            </Link>
          </div>
          <SearchTrigger />
          <div className="sf-masthead-end">
            <ShoppingActions />
          </div>
        </div>

        <nav className="sf-nav" aria-label="Jewellery categories">
          <ul className="sf-width sf-nav-list">
            {navigation.map((item) => (
              <li key={item.label} className={item.mega ? "sf-nav-item sf-has-mega" : "sf-nav-item"}>
                <Link href={item.href}>{item.label}{item.mega && <Icon name="chevronDown" size={14} />}</Link>
                {item.mega && <MegaMenu label={item.label} href={item.href} menu={item.mega} />}
              </li>
            ))}
          </ul>
        </nav>

        <MobileMenu />
        <SearchOverlay />
      </header>

      <div className="sf-trustbar">
        <ul className="sf-trustbar-track" aria-label="Palace services">
          {/* Four copies so the ticker always fills even very wide screens; it scrolls by one copy and loops. */}
          {[0, 1, 2, 3].map((copy) => serviceHighlights.map(([icon, text]) => (
            <li key={copy + text} aria-hidden={copy > 0 || undefined}><Icon name={icon} size={16} />{text}</li>
          )))}
        </ul>
      </div>
    </>
  );
}
