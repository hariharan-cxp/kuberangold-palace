import Image from "next/image";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="page-width footer-grid">
        <div className="footer-brand">
          <Link href="/" aria-label="Kuberangold Palace home">
            <Image src="/brand/footer-wordmark.svg" alt="Kuberangold Palace" width={230} height={49} />
          </Link>
          <p>Gold and silver jewellery.</p>
        </div>
        <nav aria-label="Shop footer">
          <h2>Shop</h2>
          <Link href="/collections#collections">Browse categories</Link>
          <Link href="/collections?q=Gold#collection">Gold jewellery</Link>
          <Link href="/collections?q=Silver#collection">Silver jewellery</Link>
          <Link href="/collections#occasion-title">Shop by occasion</Link>
        </nav>
        <nav aria-label="Account footer">
          <h2>Your account</h2>
          <Link href="/account/sign-in">Customer sign-in</Link>
        </nav>
        <nav aria-label="Staff footer">
          <h2>Palace staff</h2>
          <Link href="/staff/sign-in">Staff sign-in</Link>
        </nav>
      </div>
      <div className="page-width footer-bottom">© {new Date().getFullYear()} Kuberangold Palace</div>
    </footer>
  );
}
