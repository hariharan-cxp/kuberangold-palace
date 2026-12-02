import Link from "next/link";
import type { ReactNode } from "react";
import { PageBanner } from "@/components/layout/page-banner";
import { UnavailablePanel } from "@/components/layout/unavailable-panel";
import { ProductGrid } from "@/components/product/product-grid";
import { FilterForm, SortSelect } from "@/components/shop/filter-form";
import { Icon } from "@/components/ui/icon";
import { storefrontImage } from "@/content/home-merchandising";
import { shopBanner } from "@/content/shop-banners";
import { PalaceApiError } from "@/lib/api/palace-api";
import { bandsWithDesigns, priceBands } from "@/lib/catalog/price-bands";
import { CatalogUnavailableError, fetchCatalog } from "@/lib/catalog/saved-catalog";
import { metalNames, storefrontSummary } from "@/lib/catalog/storefront";
import type { Collection, PublicProduct } from "@/lib/catalog/types";

type Search = Record<string, string | string[] | undefined>;
const weights = [
  { key: "under-2", label: "Under 2 g", min: 0, max: 2 },
  { key: "2-4", label: "2 g to under 4 g", min: 2, max: 4 },
  { key: "4-up", label: "4 g and above", min: 4, max: Infinity },
];
const lowest = (p: PublicProduct) => Math.min(...p.variants.map(({ price }) => Number(price)));

/** A collection's published designs in the collection's own order (designs removed since are skipped). */
async function collectionProducts(collection: Collection) {
  return (await Promise.all(collection.products.map(async (slug) => {
    try {
      return (await fetchCatalog<PublicProduct>("/catalog/products/" + encodeURIComponent(slug))).data;
    } catch (error) {
      if (error instanceof PalaceApiError && error.status === 404) return null;
      throw error;
    }
  }))).filter((product) => product !== null);
}

/**
 * The jewellery listing with filters, sort and "Load more", for all jewellery (/shop) or for one collection
 * (/collections/[slug]). Filters apply as soon as an option is picked. Every filter option has designs behind it: the shop
 * offers the catalog's categories, metals and price bands that have designs; a collection offers only those in it.
 */
export async function CatalogListing({ search, collection }: { search: Search; collection?: Collection }) {
  const value = (key: string) => typeof search[key] === "string" ? search[key] as string : "";
  const basePath = collection ? "/collections/" + collection.slug : "/shop";
  const q = value("q");
  const category = value("category");
  const metal = value("metal") === "gold" || value("metal") === "silver" ? value("metal") : "";
  const range = priceBands.find(({ key }) => key === value("price"));
  const sort = value("sort");
  const isRings = category === "rings";

  try {
    const [{ summary }, scoped, collections] = await Promise.all([
      storefrontSummary(),
      collection ? collectionProducts(collection)
        : fetchCatalog<PublicProduct[]>("/catalog/products?" + new URLSearchParams({ q, category, metal })).then((result) => result.data),
      fetchCatalog<Collection[]>("/catalog/collections").then((result) => result.data),
    ]);
    // In a collection, the category, metal and search filters run here; for the shop the API already applied them.
    const products = collection ? scoped.filter((p) => (!category || p.category === category) && (!metal || p.details.metal === metal)
      && (!q || p.details.name.toLowerCase().includes(q.toLowerCase()))) : scoped;

    // Filter options: in a collection, only what the collection has.
    const names = new Map(summary.categories.map((item) => [item.slug, item.name]));
    const categories = collection
      ? [...new Set(scoped.map((p) => p.category))].map((slug) => ({ slug, name: names.get(slug) ?? slug })).sort((a, b) => a.name.localeCompare(b.name))
      : summary.categories;
    const metals = collection ? [...new Set(scoped.map((p) => p.details.metal).filter(Boolean))].sort() : summary.metals;
    const bands = collection
      ? priceBands.filter((band) => scoped.some((p) => lowest(p) >= band.min && lowest(p) < band.max))
      : bandsWithDesigns(summary.priceBands);

    const purities = [...new Set(products.flatMap((product) => product.variants.map((variant) => variant.details.purity)))].sort();
    const purity = isRings && purities.includes(value("purity")) ? value("purity") : "";
    const weight = isRings ? weights.find(({ key }) => key === value("weight")) : undefined;
    const visible = products.filter((product) => {
      const price = lowest(product);
      return (!range || (price >= range.min && price < range.max))
        && ((!purity && !weight) || product.variants.some(({ details }) => {
          const grams = Number(details.weight);
          return (!purity || details.purity === purity) && (!weight || (grams >= weight.min && grams < weight.max));
        }));
    });
    if (sort === "low") visible.sort((a, b) => lowest(a) - lowest(b));
    if (sort === "high") visible.sort((a, b) => lowest(b) - lowest(a));

    const requested = Number(value("shown"));
    const limit = Number.isSafeInteger(requested) && requested >= 24 ? requested : 24;
    const displayed = visible.slice(0, limit);
    const more = new URLSearchParams(Object.entries({ q, category, metal, price: range?.key ?? "", purity, weight: weight?.key ?? "",
      sort: sort === "low" || sort === "high" ? sort : "" }).filter(([, v]) => v));
    more.set("shown", String(displayed.length + 24));

    // Headings: "Rings", "Gold earrings", "Gold jewellery"; in a collection, the collection's name.
    const categoryName = names.get(category);
    const heading = collection ? collection.name
      : categoryName ? (metal ? `${metalNames[metal]} ${categoryName.toLowerCase()}` : categoryName)
        : metal ? `${metalNames[metal]} jewellery` : "Shop jewellery";
    const filterGroup = (legend: string, children: ReactNode, open = true) =>
      <details className="sf-filter" open={open}><summary>{legend}<Icon name="chevronDown" size={16} /></summary><fieldset><legend className="visually-hidden">{legend}</legend>{children}</fieldset></details>;
    const radios = (name: string, current: string, options: { value: string; label: string }[]) => options.map((item) => <label key={item.value}>
      <input type="radio" name={name} value={item.value} defaultChecked={current === item.value} />{item.label}
    </label>);
    const banner = shopBanner(category);

    return <main className="sf-main sf-listing">
      {collection?.image
        ? <PageBanner image={collection.image} alt={collection.imageAlt} />
        : <PageBanner image={storefrontImage(banner.image)} alt={banner.alt} position={banner.position} />}
      <div className="sf-listing-head">
        <div className="sf-width">
          <nav className="sf-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span>
            {collection ? <><Link href="/collections">Collections</Link><span aria-hidden="true">/</span></>
              : category && <><Link href="/shop">Jewellery</Link><span aria-hidden="true">/</span></>}
            <span aria-current="page">{heading}</span>
          </nav>
          <h1 id="catalog-heading">{heading} <span>({visible.length === 1 ? "1 design" : visible.length + " designs"})</span></h1>
        </div>
      </div>
      <section className="sf-width sf-listing-body" id="catalog-results" aria-labelledby="catalog-heading">
        <aside className="sf-filters" id="sf-filters" popover="auto" aria-labelledby="filter-heading">
          <div className="sf-filters-title"><h2 id="filter-heading">Filter by</h2><Link href={basePath + "#catalog-results"} scroll={false}>Clear all</Link>
            <button type="button" className="sf-icon-button sf-filters-close" popoverTarget="sf-filters" popoverTargetAction="hide" aria-label="Close filters"><Icon name="close" /></button></div>
          <FilterForm id="palace-shop-filters" action={basePath}>
            {q && <input type="hidden" name="q" value={q} />}
            {categories.length > 1 && filterGroup("Category", radios("category", category,
              [{ value: "", label: "All categories" }, ...categories.map((item) => ({ value: item.slug, label: item.name }))]))}
            {metals.length > 1 && filterGroup("Metal", radios("metal", metal,
              [{ value: "", label: "All metals" }, ...metals.map((slug) => ({ value: slug, label: metalNames[slug] ?? slug }))]))}
            {bands.length > 1 && filterGroup("Price", radios("price", range?.key ?? "",
              [{ value: "", label: "Any price" }, ...bands.map((band) => ({ value: band.key, label: band.filter }))]))}
            {isRings && purities.length > 1 && filterGroup("Purity", radios("purity", purity,
              [{ value: "", label: "Any purity" }, ...purities.map((item) => ({ value: item, label: item }))]), false)}
            {isRings && filterGroup("Weight", radios("weight", weight?.key ?? "",
              [{ value: "", label: "Any weight" }, ...weights.map(({ key, label }) => ({ value: key, label }))]), false)}
          </FilterForm>
          {collections.length > 0 && <nav aria-label="Collections" className="sf-filter-collections">
            <h2>Collections</h2>
            {collections.map((item) => <Link key={item.slug} href={"/collections/" + item.slug}
              aria-current={item.slug === collection?.slug ? "page" : undefined}>{item.name}</Link>)}
          </nav>}
        </aside>
        <div className="sf-results">
          <div className="sf-toolbar">
            <button type="button" className="sf-filter-open" popoverTarget="sf-filters"><Icon name="filter" size={18} />Filter</button>
            <p>{q ? <>Results for <strong>&ldquo;{q}&rdquo;</strong></> : <>Showing {displayed.length} of {visible.length}</>}</p>
            <label className="sf-sort">Sort by
              <SortSelect form="palace-shop-filters" value={sort}>
                <option value="">{collection ? "Collection order" : "Featured"}</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
              </SortSelect>
            </label>
          </div>
          <ProductGrid products={displayed} />
          {displayed.length < visible.length && <div className="sf-center">
            <p className="sf-muted">Showing {displayed.length} of {visible.length} designs</p>
            <Link className="sf-button sf-button--outline" href={basePath + "?" + more + "#catalog-results"} scroll={false}>Load more</Link>
          </div>}
        </div>
      </section>
    </main>;
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
    return <UnavailablePanel title={collection ? "This collection is unavailable for a moment" : "Jewellery is unavailable for a moment"} />;
  }
}
