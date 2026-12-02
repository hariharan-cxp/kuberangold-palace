import Link from "next/link";
import { UnavailablePanel } from "@/components/layout/unavailable-panel";
import { storefrontSummary } from "@/lib/catalog/storefront";

export const metadata = { title: "Collections" };
export const dynamic = "force-dynamic";

/** Every active collection that has designs, homepage collections first (the same order as the menus). */
export default async function CollectionsPage() {
  const { summary, source } = await storefrontSummary();
  if (source === "snapshot") return <UnavailablePanel title="Collections are unavailable for a moment" />;
  return <main className="sf-main sf-width sf-collections">
    <nav className="sf-breadcrumb" aria-label="Breadcrumb">
      <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Collections</span>
    </nav>
    <h1>Collections</h1>
    {summary.collections.length
      ? <div className="sf-tiles sf-tiles--grid">
          {summary.collections.map((item) => <Link key={item.slug} href={"/collections/" + item.slug} className="sf-tile">
            <img src={item.image} alt={item.imageAlt} loading="lazy" />
            <span className="sf-tile-copy"><strong>{item.name}</strong><span>{item.products === 1 ? "1 design" : item.products + " designs"}</span></span>
          </Link>)}
        </div>
      : <div className="sf-empty"><p>New collections are coming soon.</p><Link href="/shop" className="sf-button sf-button--outline">Browse all jewellery</Link></div>}
  </main>;
}
