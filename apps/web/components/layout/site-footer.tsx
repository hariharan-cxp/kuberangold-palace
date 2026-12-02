import Link from "next/link";
import { categoryHref, metalNames, storefrontSummary } from "@/lib/catalog/storefront";

type Column = { id: string; title: string; links: [string, string][]; note?: string };

const fixedColumns: Column[] = [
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

const list = (words: string[]) => words.length < 2 ? words.join("") : words.slice(0, -1).join(", ") + " and " + words.at(-1);

/**
 * Four link columns and a short shop-online note on a warm band, then the copyright line. The Shopping column and the note
 * come from the catalog like the header: only metals, categories and collections that have designs.
 */
export async function SiteFooter() {
  const { summary } = await storefrontSummary();
  const shopping: Column = { id: "sf-footer-shopping", title: "Shopping", links: [
    ["All jewellery", "/shop"],
    ...summary.metals.filter((metal) => metalNames[metal]).map((metal): [string, string] => [metalNames[metal] + " jewellery", "/shop?metal=" + metal]),
    ...(summary.collections.length ? [["Collections", "/collections"] as [string, string]] : []),
    ["Gifting", "/#gifting"],
  ] };
  // The first 5 categories in the staff display order, so the column stays as short as the others.
  const categoryColumn: Column = { id: "sf-footer-categories", title: "Shop by category",
    links: summary.categories.slice(0, 5).map((item): [string, string] => [item.name, categoryHref(item.slug)]) };
  const columns = [shopping, ...(categoryColumn.links.length ? [categoryColumn] : []), ...fixedColumns];
  const metals = list(summary.metals.map((metal) => (metalNames[metal] ?? metal).toLowerCase()));
  const categories = list(summary.categories.map((item) => item.name.toLowerCase()));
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
          <p>Browse {metals ? metals + " " : ""}jewellery from Kuberangold Palace{categories ? ": " + categories : ""}, with the price shown
            for every size. Save designs to your wishlist and check delivery to your PIN code before you buy.</p>
        </div>
      </div>
      <div className="sf-width sf-footer-bottom">
        <p>© {new Date().getFullYear()} Kuberangold Palace. All rights reserved.</p>
      </div>
    </footer>
  );
}
