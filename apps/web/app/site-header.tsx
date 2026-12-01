import Image from "next/image";
import Link from "next/link";
import { SiteSearch } from "./home/site-search";

export function SiteHeader() {
  return (
    <>
      <header className="site-header">
        <div className="page-width navigation">
          <Link href="/" className="wordmark">
            <picture>
              <source media="(max-width: 660px)" srcSet="/brand/mobile-header.svg" width={1050} height={250} />
              {/* eslint-disable-next-line @next/next/no-img-element -- The supplied SVG is already the final asset. */}
              <img src="/brand/horizontal.svg" alt="Kuberangold Palace" width={1500} height={320} />
            </picture>
          </Link>
          <SiteSearch />
          <ShoppingActions />
        </div>
      </header>
      <PrimaryNav />
    </>
  );
}

const navigation = [
  ["All jewellery", "/#collections"],
  ["Gold Jewellery", "/#gold-jewellery"],
  ["Silver Jewellery", "/#silver-jewellery"],
  ["Rings", "/#rings"],
  ["Earrings", "/#earrings"],
  ["Pendants", "/#pendants"],
  ["Shop by Occasion", "/#occasion-title"],
] as const;

function PrimaryNav() {
  return (
    <div className="jewellery-nav-bar">
      <nav className="page-width jewellery-nav" aria-label="Jewellery navigation">
        {navigation.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
      </nav>
    </div>
  );
}

const shoppingActions = [
  { id: "bag", label: "Shopping bag", icon: "cart.svg", counted: true, message: "Shopping bag access is currently unavailable." },
  { id: "wishlist", label: "Wishlist", icon: "wishlist.svg", counted: true, message: "Wishlist access is currently unavailable." },
  { id: "account", label: "Sign in", icon: "user.svg", counted: false, message: "Palace customer sign-in is currently unavailable." },
] as const;

function ShoppingActions() {
  return (
    <>
      <nav aria-label="Shopping and account" className="storefront-utilities">
        {shoppingActions.map(({ id, label, icon, counted }) => (
          <button key={id} type="button" className={counted ? "storefront-account storefront-account--counted" : "storefront-account"}
            popoverTarget={`palace-${id}-panel`} aria-label={label} title={label}>
            <Image src={`/storefront-reference/${icon}`} alt="" width={21} height={21} />
            {counted && <span className={`storefront-count storefront-count--${id}`} aria-hidden="true">0</span>}
          </button>
        ))}
      </nav>
      {shoppingActions.map(({ id, label, message }) => (
        <aside key={id} className="storefront-account-panel" id={`palace-${id}-panel`}
          popover="auto" aria-labelledby={`palace-${id}-title`}>
          <button type="button" className="storefront-account" popoverTarget={`palace-${id}-panel`}
            popoverTargetAction="hide" aria-label={`Close ${label}`}>×</button>
          <h2 id={`palace-${id}-title`}>{label}</h2>
          <p>{message}</p>
        </aside>
      ))}
    </>
  );
}
