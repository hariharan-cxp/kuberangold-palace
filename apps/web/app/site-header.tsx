import Image from "next/image";
import Link from "next/link";
import { Icon, type IconName } from "./storefront/icons";
import { categories, menuFeature, stock } from "./storefront/stock";

// Owner to confirm these service statements before launch.
export const serviceHighlights: readonly [IconName, string][] = [
  ["certificate", "BIS hallmarked gold"],
  ["shield", "Secure payments"],
  ["truck", "Insured delivery"],
  ["gem", "Certified diamonds"],
  ["returns", "Easy exchange"],
];

const priceLinks = [
  ["Under ₹15,000", "under-15000"],
  ["₹15,000 – ₹30,000", "15000-30000"],
  ["₹30,000 and above", "30000-up"],
] as const;

type MenuItem = { label: string; href: string; mega?: { title: string; base: string } };
const navigation: readonly MenuItem[] = [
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

      <MobileDrawer />
    </header>
  );
}

function MegaMenu({ title, base }: { title: string; base: string }) {
  return (
    <div className="sf-mega">
      <div className="sf-width sf-mega-grid">
        <div>
          <p className="sf-mega-title">Shop by category</p>
          <ul className="sf-mega-categories">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link href={`${base}category=${category.slug}`}>
                  <Image src={stock(category.image)} alt="" width={56} height={56} />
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
          <Image src={stock(menuFeature.image)} alt="" width={420} height={280} />
          <strong>{menuFeature.title}</strong>
          <span>{menuFeature.text} <Icon name="chevronRight" size={14} /></span>
        </Link>
      </div>
    </div>
  );
}

function MobileDrawer() {
  return (
    <aside id="sf-drawer" popover="auto" className="sf-drawer" aria-label="Menu">
      <div className="sf-drawer-head">
        <Link href="/account" className="sf-drawer-account"><Icon name="user" />Sign in / My Palace</Link>
        <button type="button" className="sf-icon-button" popoverTarget="sf-drawer" popoverTargetAction="hide" aria-label="Close menu">
          <Icon name="close" />
        </button>
      </div>
      <nav aria-label="Mobile categories">
        {navigation.map((item) => item.mega
          ? <details key={item.label} className="sf-drawer-group">
              <summary>{item.label}<Icon name="chevronDown" size={16} /></summary>
              <ul>
                <li><Link href={item.href}>View all</Link></li>
                {categories.map((category) => <li key={category.slug}>
                  <Link href={`${item.mega!.base}category=${category.slug}`}>
                    <Image src={stock(category.image)} alt="" width={36} height={36} />{category.name}
                  </Link>
                </li>)}
              </ul>
            </details>
          : <Link key={item.label} href={item.href} className="sf-drawer-link">{item.label}</Link>)}
      </nav>
    </aside>
  );
}

const shoppingActions = [
  { id: "wishlist", label: "Wishlist", icon: "heart", message: "Your wishlist arrives with Palace customer accounts. Sign in to be ready for it." },
  { id: "bag", label: "Bag", icon: "bag", message: "Your shopping bag is empty. The Palace bag and checkout are coming soon." },
] as const;

function ShoppingActions() {
  return (
    <>
      <nav aria-label="Shopping and account" className="sf-actions">
        <Link href="/#stores" className="sf-action sf-action--wide"><Icon name="store" /><span>Stores</span></Link>
        {shoppingActions.map(({ id, label, icon }) => (
          <button key={id} type="button" className="sf-action" popoverTarget={`sf-${id}-panel`} aria-label={label}>
            <Icon name={icon} />
            <span className="sf-action-label">{label}</span>
            <span className="sf-count" aria-hidden="true">0</span>
          </button>
        ))}
        <Link href="/account" className="sf-action" aria-label="My Palace account"><Icon name="user" /><span className="sf-action-label">Account</span></Link>
      </nav>
      {shoppingActions.map(({ id, label, message }) => (
        <aside key={id} className="sf-panel" id={`sf-${id}-panel`} popover="auto" aria-labelledby={`sf-${id}-title`}>
          <div className="sf-panel-head">
            <h2 id={`sf-${id}-title`}>{label === "Bag" ? "Shopping bag" : label}</h2>
            <button type="button" className="sf-icon-button" popoverTarget={`sf-${id}-panel`} popoverTargetAction="hide" aria-label={`Close ${label}`}>
              <Icon name="close" />
            </button>
          </div>
          <div className="sf-panel-empty">
            <Icon name={id === "bag" ? "bag" : "heart"} size={44} />
            <p>{message}</p>
            <Link href="/shop" className="sf-button">Continue shopping</Link>
          </div>
        </aside>
      ))}
    </>
  );
}
