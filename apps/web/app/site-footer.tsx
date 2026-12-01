import Image from "next/image";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="page-width footer-grid">
        <div className="footer-brand">
          <Link href="/" aria-label="Kuberangold Palace home">
            <Image src="/brand/header-footer/footer-full-640w.png" alt="Kuberangold Palace" width={230} height={41} />
          </Link>
          <p>Gold and silver jewellery.</p>
        </div>
        <nav aria-label="Shop footer">
          <h2>Shop</h2>
          <Link href="/#collections">Browse categories</Link>
          <Link href="/#gold-jewellery">Gold jewellery</Link>
          <Link href="/#silver-jewellery">Silver jewellery</Link>
          <Link href="/#occasion-title">Shop by occasion</Link>
        </nav>
        <div>
          <h2>Your account</h2>
          <button type="button" className="footer-action" popoverTarget="palace-account-panel">Customer sign-in</button>
        </div>
        <div>
          <h2>Palace staff</h2>
          <button type="button" className="footer-action" popoverTarget="palace-staff-panel">Staff sign-in</button>
        </div>
      </div>
      <aside className="storefront-account-panel" id="palace-staff-panel" popover="auto" aria-labelledby="palace-staff-title">
        <button type="button" className="storefront-account" popoverTarget="palace-staff-panel"
          popoverTargetAction="hide" aria-label="Close staff sign-in">×</button>
        <h2 id="palace-staff-title">Staff sign-in</h2>
        <p>Palace staff sign-in is currently unavailable.</p>
      </aside>
      <div className="page-width footer-bottom">© {new Date().getFullYear()} Kuberangold Palace</div>
    </footer>
  );
}
