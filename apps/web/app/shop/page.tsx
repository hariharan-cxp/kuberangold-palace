import Link from "next/link";
import type { ReactNode } from "react";
import { UnavailablePanel } from "@/components/layout/unavailable-panel";
import { CatalogUnavailableError, fetchCatalog } from "@/lib/catalog/saved-catalog";
import { metalNames, storefrontSummary } from "@/lib/catalog/storefront";
import { ProductGrid } from "@/components/product/product-grid";
import { FilterForm, SortSelect } from "@/components/shop/filter-form";
import { Icon } from "@/components/ui/icon";
import { PageBanner } from "@/components/layout/page-banner";
import { storefrontImage } from "@/content/home-merchandising";
import { shopBanner } from "@/content/shop-banners";
import type { Category, Collection, PublicProduct } from "@/lib/catalog/types";

export const metadata = { title: "Shop jewellery" };

const prices = [
  { value: "under-15000", name: "Under ₹15,000", min: 0, max: 15000 },
  { value: "15000-30000", name: "₹15,000 to under ₹30,000", min: 15000, max: 30000 },
  { value: "30000-up", name: "₹30,000 and above", min: 30000, max: Infinity },
];

export default async function ShopPage({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  const search = await searchParams;
  const value = (key: string) => typeof search[key] === "string" ? search[key] as string : "";
  const category = value("category");
  const metal = value("metal") === "gold" || value("metal") === "silver" ? value("metal") : "";
  const isRings = category === "rings";
  const metalTitle = metal === "gold" ? "Gold jewellery" : metal === "silver" ? "Silver jewellery" : "Shop jewellery";
  const title = isRings ? (metal === "gold" ? "Gold rings" : metal === "silver" ? "Silver rings" : "Rings") : metalTitle;
  const query = new URLSearchParams({ q: value("q"), category, metal });
  const range = prices.find(({ value: key }) => key === value("price"));
  const sort = value("sort");
  const firstPrice = (p: PublicProduct) => Math.min(...p.variants.map(({ price }) => Number(price)));

  try {
    const [products, categories, collections] = await Promise.all([
      fetchCatalog<PublicProduct[]>("/catalog/products?" + query).then((result) => result.data),
      // Categories with designs only, so no filter option leads to an empty page.
      storefrontSummary().then(({ summary }): Category[] => summary.categories),
      fetchCatalog<Collection[]>("/catalog/collections").then((result) => result.data),
    ]);
    const purities = [...new Set(products.flatMap((product) => product.variants.map((variant) => variant.details.purity)))].sort();
    const purity = isRings && purities.includes(value("purity")) ? value("purity") : "";
    const weights = [
      { key: "under-2", label: "Under 2 g", min: 0, max: 2 },
      { key: "2-4", label: "2 g to under 4 g", min: 2, max: 4 },
      { key: "4-up", label: "4 g and above", min: 4, max: Infinity },
    ];
    const weight = isRings ? weights.find(({ key }) => key === value("weight")) : undefined;
    const visible = products.filter((product) => {
      const price = firstPrice(product);
      return (!range || (price >= range.min && price < range.max))
        && ((!purity && !weight) || product.variants.some(({ details }) => {
          const grams = Number(details.weight);
          return (!purity || details.purity === purity) && (!weight || (grams >= weight.min && grams < weight.max));
        }));
    });
    if (sort === "low") visible.sort((a, b) => firstPrice(a) - firstPrice(b));
    if (sort === "high") visible.sort((a, b) => firstPrice(b) - firstPrice(a));

    const requested = Number(value("shown"));
    const limit = Number.isSafeInteger(requested) && requested >= 24 ? requested : 24;
    const displayed = visible.slice(0, limit);
    const more = new URLSearchParams(query);
    if (range) more.set("price", range.value);
    if (purity) more.set("purity", purity);
    if (weight) more.set("weight", weight.key);
    if (sort === "low" || sort === "high") more.set("sort", sort);
    more.set("shown", String(displayed.length + 24));

    // Every category gets its own heading, with the metal when one is chosen: "Rings", "Gold earrings".
    const categoryName = categories.find((item) => item.slug === category)?.name;
    const heading = categoryName ? (metal ? `${metalNames[metal]} ${categoryName.toLowerCase()}` : categoryName) : title;
    const filterGroup = (legend: string, children: ReactNode, open = true) =>
      <details className="sf-filter" open={open}><summary>{legend}<Icon name="chevronDown" size={16} /></summary><fieldset><legend className="visually-hidden">{legend}</legend>{children}</fieldset></details>;

    const banner = shopBanner(category);
    return <main className="sf-main sf-listing">
      <PageBanner image={storefrontImage(banner.image)} alt={banner.alt} position={banner.position} />
      <div className="sf-listing-head">
        <div className="sf-width">
          <nav className="sf-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span>
            {(isRings || category) && <><Link href="/shop">Jewellery</Link><span aria-hidden="true">/</span></>}
            <span aria-current="page">{heading}</span>
          </nav>
          <h1 id="catalog-heading">{heading} <span>({visible.length === 1 ? "1 design" : visible.length + " designs"})</span></h1>
        </div>
      </div>
      <section className="sf-width sf-listing-body" id="catalog-results" aria-labelledby="catalog-heading">
        <aside className="sf-filters" id="sf-filters" popover="auto" aria-labelledby="filter-heading">
          <div className="sf-filters-title"><h2 id="filter-heading">Filter by</h2><Link href={isRings ? "/shop?category=rings#catalog-results" : "/shop#catalog-results"}>Clear all</Link>
            <button type="button" className="sf-icon-button sf-filters-close" popoverTarget="sf-filters" popoverTargetAction="hide" aria-label="Close filters"><Icon name="close" /></button></div>
          <FilterForm id="palace-shop-filters">
            {value("q") && <input type="hidden" name="q" value={value("q")} />}
            {isRings ? <input type="hidden" name="category" value="rings" /> : filterGroup("Category",
              [{ slug: "", name: "All categories" }, ...categories].map((item) => <label key={item.slug}>
                <input type="radio" name="category" value={item.slug} defaultChecked={category === item.slug} />{item.name}
              </label>))}
            {filterGroup("Metal", [{ slug: "", name: "All metals" }, { slug: "gold", name: "Gold" }, { slug: "silver", name: "Silver" }].map((item) => <label key={item.slug}>
              <input type="radio" name="metal" value={item.slug} defaultChecked={metal === item.slug} />{item.name}
            </label>))}
            {filterGroup("Price", [{ value: "", name: "Any price" }, ...prices].map((item) => <label key={item.value}>
              <input type="radio" name="price" value={item.value} defaultChecked={(range?.value ?? "") === item.value} />{item.name}
            </label>))}
            {isRings && <>
              {filterGroup("Purity", <>
                <label><input type="radio" name="purity" value="" defaultChecked={!purity} />Any purity</label>
                {purities.map((item) => <label key={item}>
                  <input type="radio" name="purity" value={item} defaultChecked={purity === item} />{item}
                </label>)}
              </>, false)}
              {filterGroup("Weight", <>
                <label><input type="radio" name="weight" value="" defaultChecked={!weight} />Any weight</label>
                {weights.map(({ key, label }) => <label key={key}>
                  <input type="radio" name="weight" value={key} defaultChecked={weight?.key === key} />{label}
                </label>)}
              </>, false)}
            </>}
          </FilterForm>
          {collections.length > 0 && <nav aria-label="Collections" className="sf-filter-collections">
            <h2>Collections</h2>
            {collections.map((item) => <Link key={item.slug} href={"/collections/" + item.slug}>{item.name}</Link>)}
          </nav>}
        </aside>
        <div className="sf-results">
          <div className="sf-toolbar">
            <button type="button" className="sf-filter-open" popoverTarget="sf-filters"><Icon name="filter" size={18} />Filter</button>
            <p>{value("q") ? <>Results for <strong>&ldquo;{value("q")}&rdquo;</strong></> : <>Showing {displayed.length} of {visible.length}</>}</p>
            <label className="sf-sort">Sort by
              <SortSelect form="palace-shop-filters" value={sort}>
                <option value="">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
              </SortSelect>
            </label>
          </div>
          <ProductGrid products={displayed} />
          {displayed.length < visible.length && <div className="sf-center">
            <p className="sf-muted">Showing {displayed.length} of {visible.length} designs</p>
            <Link className="sf-button sf-button--outline" href={"/shop?" + more + "#catalog-results"}>Load more</Link>
          </div>}
        </div>
      </section>
    </main>;
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
    return <UnavailablePanel title="Jewellery is unavailable for a moment" />;
  }
}
