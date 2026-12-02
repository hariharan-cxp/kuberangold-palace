import Link from "next/link";

const columns: { id: string; title: string; links: [string, string][]; note?: string }[] = [
  { id: "sf-footer-shopping", title: "Shopping", links: [
    ["All jewellery", "/shop"], ["Gold jewellery", "/shop?metal=gold"], ["Diamond jewellery", "/shop?q=diamond"],
    ["Silver jewellery", "/shop?metal=silver"], ["Rings", "/shop?category=rings"], ["Earrings", "/shop?category=earrings"],
    ["Necklaces", "/shop?category=necklaces"], ["Gifting", "/#gifting"],
  ] },
  { id: "sf-footer-service", title: "Customer services", links: [
    ["My orders", "/account/orders"], ["My wishlist", "/wishlist"], ["Saved addresses", "/account/addresses"],
    ["Account settings", "/account"], ["My bag", "/bag"],
  ] },
  { id: "sf-footer-help", title: "Let us help you", links: [
    ["FAQ", "/#faq"], ["Sign in", "/account/sign-in"], ["Create an account", "/account/sign-up"], ["Forgot password", "/account/forgot-password"],
  ] },
  { id: "sf-footer-company", title: "Our company", note: "Showroom details are coming soon.", links: [
    ["Photo credits", "/credits"], ["Staff sign-in", "/staff/sign-in"],
  ] },
];

/** Four link columns and a short shop-online note on a warm band, then the copyright line. */
export function SiteFooter() {
  return (
    <footer className="sf-footer">
      <div className="sf-width sf-footer-grid">
        {columns.map((column) => (
          <nav key={column.id} aria-labelledby={column.id} id={column.id === "sf-footer-company" ? "stores" : undefined}>
            <h2 id={column.id}>{column.title}</h2>
            <ul>
              {column.note && <li className="sf-footer-note">{column.note}</li>}
              {column.links.map(([label, href]) => <li key={label}><Link href={href}>{label}</Link></li>)}
            </ul>
          </nav>
        ))}
        <div className="sf-footer-about">
          <h2>Shop Kuberangold Palace online</h2>
          <p>Browse gold, diamond and silver jewellery from Kuberangold Palace: rings, earrings, necklaces and gifts,
            with the price shown for every size. Save designs to your wishlist and check delivery to your PIN code before you buy.</p>
        </div>
      </div>
      <div className="sf-width sf-footer-bottom">
        <p>© {new Date().getFullYear()} Kuberangold Palace. All rights reserved.</p>
      </div>
    </footer>
  );
}
