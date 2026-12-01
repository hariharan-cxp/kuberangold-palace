import Image from "next/image";
import Link from "next/link";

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
          <form className="site-search" method="get" action="/collections#collection" role="search">
            <label className="visually-hidden" htmlFor="palace-search">Search jewellery</label>
            <input id="palace-search" name="q" type="search" placeholder="Search rings, earrings, pendants…" maxLength={80} />
            <button type="submit" aria-label="Search"><Image src="/storefront-reference/search.svg" alt="" width={20} height={20} /></button>
          </form>
          <nav aria-label="Shopping and account" className="storefront-utilities">
            <Link href="/account/sign-in" className="storefront-account storefront-account--counted" aria-label="Shopping bag, 0 items. Sign in to access." title="Shopping bag">
              <Image src="/storefront-reference/cart.svg" alt="" width={21} height={21} />
              <span className="storefront-count" aria-hidden="true">0</span>
            </Link>
            <Link href="/account/sign-in" className="storefront-account storefront-account--counted" aria-label="Wishlist, 0 items. Sign in to access." title="Wishlist">
              <Image src="/storefront-reference/wishlist.svg" alt="" width={21} height={21} />
              <span className="storefront-count storefront-count--wishlist" aria-hidden="true">0</span>
            </Link>
            <button type="button" className="storefront-account" popoverTarget="palace-account-panel" aria-label="Account" title="Account">
              <Image src="/storefront-reference/user.svg" alt="" width={21} height={21} />
            </button>
          </nav>
          <aside className="storefront-account-panel" id="palace-account-panel" popover="auto" aria-labelledby="palace-account-title">
            <button type="button" className="storefront-account" popoverTarget="palace-account-panel" popoverTargetAction="hide" aria-label="Close account panel">&#215;</button>
            <h2 id="palace-account-title">Your Palace account</h2>
            <Link href="/account/sign-in">Sign in <span aria-hidden="true">&#8599;</span></Link>
          </aside>
        </div>
      </header>
      <div className="jewellery-nav-bar">
        <nav className="page-width jewellery-nav" aria-label="Jewellery navigation">
          <Link href="/collections#collections">All jewellery</Link>
          <Link href="/collections?q=Gold#collection">Gold Jewellery</Link>
          <Link href="/collections?q=Silver#collection">Silver Jewellery</Link>
          <Link href="/collections?q=Rings#collection">Rings</Link>
          <Link href="/collections?q=Earrings#collection">Earrings</Link>
          <Link href="/collections?q=Pendants#collection">Pendants</Link>
          <Link href="/collections#occasion-title">Shop by Occasion</Link>
        </nav>
      </div>
    </>
  );
}
