import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { shopCategories } from "@/content/home-merchandising";
import { serviceHighlights } from "@/content/service-highlights";

export function SiteFooter() {
  return (
    <footer className="sf-footer">
      <ul className="sf-width sf-assurance" aria-label="Palace services">
        {serviceHighlights.map(([icon, text]) => <li key={text}><Icon name={icon} size={30} /><span>{text}</span></li>)}
      </ul>

      <div className="sf-width sf-footer-grid">
        <div className="sf-footer-brand">
          <Link href="/" aria-label="Kuberangold Palace home">
            <Image src="/brand/header-footer/footer-full-640w.png" alt="Kuberangold Palace" width={220} height={40} />
          </Link>
          <p>Gold, diamond and silver jewellery, crafted and certified by Kuberangold Palace.</p>
        </div>
        <nav aria-labelledby="sf-footer-shop">
          <h2 id="sf-footer-shop">Jewellery</h2>
          <ul>
            {shopCategories.slice(0, 6).map((category) => <li key={category.slug}><Link href={`/shop?category=${category.slug}`}>{category.name}</Link></li>)}
          </ul>
        </nav>
        <nav aria-labelledby="sf-footer-metal">
          <h2 id="sf-footer-metal">Shop by metal</h2>
          <ul>
            <li><Link href="/shop?metal=gold">Gold jewellery</Link></li>
            <li><Link href="/shop?q=diamond">Diamond jewellery</Link></li>
            <li><Link href="/shop?metal=silver">Silver jewellery</Link></li>
            <li><Link href="/shop">All jewellery</Link></li>
          </ul>
        </nav>
        <nav aria-labelledby="sf-footer-help" id="help">
          <h2 id="sf-footer-help">Customer care</h2>
          <ul>
            <li><Link href="/account">My Palace</Link></li>
            <li><Link href="/account/sign-in">Sign in</Link></li>
            <li><Link href="/account/sign-up">Create an account</Link></li>
            <li><Link href="/account">Track your order</Link></li>
          </ul>
        </nav>
        <div className="sf-footer-contact" id="stores">
          <h2>Visit Palace</h2>
          <p><Icon name="store" size={18} />Showroom details are coming soon.</p>
          <p><Icon name="mail" size={18} />Write to us from My Palace once you sign in.</p>
        </div>
      </div>

      <div className="sf-footer-bottom">
        <div className="sf-width sf-footer-bottom-row">
          <span>© {new Date().getFullYear()} Kuberangold Palace. All rights reserved.</span>
          <nav aria-label="Footer legal">
            <Link href="/credits">Photo credits</Link>
            <Link href="/staff/sign-in">Staff sign-in</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
