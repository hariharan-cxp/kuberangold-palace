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
          <nav aria-label="Account navigation">
            <Link href="/account/sign-in" className="storefront-account"><Image src="/storefront-reference/user.svg" alt="" width={22} height={22} /><span>Sign in</span></Link>
          </nav>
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
