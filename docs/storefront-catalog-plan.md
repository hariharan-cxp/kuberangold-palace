# Storefront from the staff catalog: plan

Status: **built** (2 December 2026). The owner approved S1–S5. Differences from the plan, and what is still to verify:

- The API change (migration `V23__collection_homepage_position.sql` and `GET /catalog/storefront`) takes effect when the API is restarted. Until then the storefront browses from the built-in snapshot and shows the saved-prices notice.
- The storefront summary is one endpoint; the bar shows All Jewellery, Gold and Silver (when stocked), Collections, the three categories with the most designs, and Gifting.
- The shop's category filter lists only categories with designs.
- Staff collections list has a **Homepage** column ("Row 2"), and the collection form a **Homepage** section with **Show on homepage** and **Position**.
- Added after review: price bands come with design counts (`priceBands` in the summary), so empty bands are hidden in the menus, "Find Your Price" and the filter. "Popular searches" became "Popular right now", linking to real categories and collections. Filters and sort apply as soon as an option is picked (no Apply or Go button). Collection pages have the same filters as the shop, limited to what the collection contains.
- `scripts/storefront-check.mjs` checks the summary against the catalog and the staff homepage switch. It, the browser walkthrough and the API-off check run after the API restart.

Goal: what staff add in the workspace (products, categories, collections) is what the storefront shows. The homepage, header menus, shop listing and collection pages read the Palace catalog API. No sample products, made-up prices or links that lead to empty pages.

## Today

| Storefront part | Source now | Problem |
|---|---|---|
| Header category bar and mega menus | `content/navigation.ts`, hard-coded | Fixed links. "Nose Pins" goes to `nose-pins`, but the real slug is `nosepins`, so the page is empty. "Diamond Jewellery" is a text search for "diamond". Occasion links are guesses. Collections never appear. |
| Homepage category tiles | `shopCategories`, hard-coded stock photos | Not tied to the database categories. |
| New arrivals, Budget picks, Heirloom rails | 25 synthetic products in `home-merchandising.ts` | Not real products. Cards link to a category, not a product. Prices are made up. |
| Gold, Diamond and Silver tiles | Hard-coded | The Diamond tile goes to Rings. |
| Hero, editorial banners, story, everyday feature | Hard-coded photos and links | Photos are fine (owner-supplied and licensed). Links are guesses. |
| Shop listing `/shop` | Catalog API | Works. Categories come from the API, but the heading is special-cased for rings. |
| Collection page `/collections/[slug]` | Catalog API | Works, but nothing links to it. |

Staff can manage products (name, description, metal, category, image URLs, SKUs, prices, publish) and collections (name, banner image, ordered products, active). Categories are a fixed list of 7 in the database, with no image and no staff screen.

## Rules

1. Every product, price and photo of a product on the storefront is a published product from the catalog API.
2. Every link opens a page with something in it: empty categories and empty or inactive collections are left out of menus and the homepage.
3. Slugs come from the API, never typed by hand.
4. Owner-supplied lifestyle photos (hero, banners) stay. They are page decoration, not products. Their links point at real categories or collections.
5. The storefront stands on its own when the API is off (section 7). Pages never show an error screen just because the backend is unavailable.

## Changes

### 1. API: one storefront summary call

`GET /catalog/storefront` returns:

- **categories**: those with at least one published product, each with a count and a cover image. The cover is the first image of the newest published product in that category, or none.
- **collections**: active collections with at least one published product, in homepage order, each with its first 8 published products as cards (slug, name, image, lowest price, category).
- **metals**: which metals have published products (gold, silver), for the Gold and Silver menus and tiles.

This is one call for the header and homepage instead of many. It uses the same published-only rules as `/catalog/products`.

### 2. Collections: shown on the homepage, in order (staff workspace)

New Flyway migration (a new file; applied migrations stay unchanged): `collection.homepage_position integer null`.

The staff collection form gains a **Show on homepage** switch and a **Position** field (1 = first). Collections without a position still appear in menus and have their own page, but don't get a homepage row.

### 3. Header menus

Built from the summary:

- **All Jewellery** mega menu: real categories with their cover images, collections, and price links (the price filter already works).
- **Gold Jewellery** and **Silver Jewellery**: shown only when that metal has products. Their categories are those that have products in that metal.
- **Diamond Jewellery** is replaced by **Collections**, because products have no diamond field. A diamond flag can come later.
- The bar's single links (Rings, Earrings, Necklaces) become the categories with the most products, up to 4.
- Occasion links (Wedding, Engagement and so on) are removed. They pointed at guessed categories. Collections take their place.

### 4. Homepage

| Section | Becomes |
|---|---|
| Hero carousel | Same photos; buttons link to a real category or collection |
| Shop by category | Real categories with product photos (falls back to the current stock photo for that slug) and counts |
| New arrivals, Budget picks, Heirloom | One product row per homepage collection, in position order, titled with the collection name and linking to its page. Cards open the product page and show the real lowest price. |
| Gold, Diamond, Silver tiles | Gold, Silver, and the first homepage collection |
| Shop by budget | Unchanged (real price filter) |
| Editorial banners, story, everyday feature, gifting | Same photos; links checked against real categories and collections, hidden if the target is empty |
| Trending searches | Unchanged (search works on real names) |

The sample product lists in `home-merchandising.ts` are deleted.

### 5. Listing and collection pages

- `/shop` headings and breadcrumbs use the category name from the API for every category, not just rings.
- New `/collections` page listing every active collection (banner and name). The menus link to it.
- Empty states link back to All Jewellery.

### 6. Data for review

The local database was reset and has no products. The owner's `scripts/seed-palace-demo.sql` adds 60 synthetic designs and collections, so the storefront can be reviewed with content. It only adds synthetic rows. It is run once, with the owner's OK.

### 7. Works when the backend is off

The web app keeps its own copy of the catalog so shoppers can still browse:

1. **Last known catalog.** Each successful storefront summary and product list is cached by the web server for 5 minutes. When the API can't be reached, the web server keeps serving the last good copy, so menus, homepage rows, listings, collection and product pages still show real products and prices.
2. **Built-in snapshot.** On a cold start with nothing cached (for example the web server restarted while the API was off), the menus and category tiles come from a snapshot bundled with the frontend: the 7 categories, Gold and Silver, and the price links, with the current stock photos. Homepage product rows are left out. Every link still opens a page.
3. **Pages that need live data** (bag, checkout, sign-in, account, order tracking) show a calm "This is unavailable for a moment. Please try again shortly" panel with a Retry button and a link back to the shop, instead of an error page. No order or payment is ever made from cached data, and prices are re-checked by the API at checkout as today.
4. **A small notice** on cached pages: "Showing saved prices. Prices are confirmed at checkout." It only appears while the API is unreachable.
5. Timeouts: storefront API calls give up after 3 seconds, so a stopped backend doesn't make pages hang.

## Checks

- An API script checks that the summary's categories, counts and collection products match `/catalog/products` and `/catalog/collections`. It also checks that a draft product, an inactive collection and an empty category never appear.
- Browser check at 1440 and 390: every header, mega menu and homepage link opens a page with at least one product; no console errors.
- Staff check: publishing a product in a new category makes that category appear on the storefront. Turning **Show on homepage** off removes the row.
- With the API stopped: the homepage, menus, `/shop`, a category, a collection and a product page all load (from cache, then from the snapshot after a web restart). The bag and checkout show the unavailable panel. Nothing shows an error screen or hangs longer than 3 seconds.
- Next production build; Maven compile.

## Decisions for the owner

- **S1.** Homepage product rows come from collections that staff mark **Show on homepage**. *(Recommended.)*
- **S2.** Replace the Diamond Jewellery menu with Collections until products have a diamond field. *(Recommended.)*
- **S3.** Hide empty categories and collections from the storefront. *(Recommended.)*
- **S4.** Run the demo seed so there is content to review. *(Recommended.)*
- **S5.** When the backend is off, serve the last known catalog, and the built-in category snapshot on a cold start; live pages show a retry panel. *(Recommended.)*
