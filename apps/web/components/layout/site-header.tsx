import Image from "next/image";
import Link from "next/link";
import { MegaMenu } from "@/components/layout/mega-menu";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { ShoppingActions } from "@/components/layout/shopping-actions";
import { Icon } from "@/components/ui/icon";
import { navigation } from "@/content/navigation";
import { serviceHighlights } from "@/content/service-highlights";

export function SiteHeader() {
  return (
    <header className="sf-header">
      <div className="sf-topbar">
        <div className="sf-width sf-topbar-row">
          <a href="#help" className="sf-topbar-link"><Icon name="phone" size={15} />Customer care</a>
          <ul className="sf-marquee" aria-label="Palace services">
            {serviceHighlights.map(([icon, text]) => <li key={text}><Icon name={icon} size={15} />{text}</li>)}
          </ul>
          <Link href="/account" className="sf-topbar-link">Track order</Link>
        </div>
      </div>

      <div className="sf-width sf-masthead">
        <button type="button" className="sf-icon-button sf-menu-button" popoverTarget="sf-drawer" aria-label="Open menu">
          <Icon name="menu" />
        </button>
        <Link href="/" className="sf-logo" aria-label="Kuberangold Palace home">
          <Image src="/brand/header-footer/header-full-640w.png" alt="Kuberangold Palace"
            width={640} height={115} sizes="(max-width: 760px) 150px, 210px" preload />
        </Link>
        <form className="sf-search" role="search" action="/shop">
          <label className="visually-hidden" htmlFor="sf-search-input">Search jewellery</label>
          <input id="sf-search-input" name="q" type="search" placeholder="Search for rings, earrings, chains…" maxLength={80} required />
          <button type="submit" aria-label="Search"><Icon name="search" size={20} /></button>
        </form>
        <ShoppingActions />
      </div>

      <nav className="sf-nav" aria-label="Jewellery categories">
        <ul className="sf-width sf-nav-list">
          {navigation.map((item) => (
            <li key={item.label} className={item.mega ? "sf-nav-item sf-has-mega" : "sf-nav-item"}>
              <Link href={item.href}>{item.label}{item.mega && <Icon name="chevronDown" size={14} />}</Link>
              {item.mega && <MegaMenu {...item.mega} />}
            </li>
          ))}
        </ul>
      </nav>

      <nav className="sf-chips" aria-label="Popular categories">
        {navigation.map((item) => <Link key={item.label} href={item.href}>{item.label}</Link>)}
      </nav>

      <MobileMenu />
    </header>
  );
}
