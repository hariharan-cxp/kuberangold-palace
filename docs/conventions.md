# Palace naming and code conventions

Name a file and its main export after what it does in Palace. Do not name it after its appearance, an implementation detail, or a reference website. A new developer should be able to guess a file's path from the feature it belongs to.

## General rules

- Use business terms consistently. In Palace, **stock** means SKU inventory, **product** is a catalog item with one or more **variants** (SKUs), and a **collection** is an editorial grouping of products. Do not reuse these words for anything else.
- Keep one main component, class or record per file, and name the file after it.
- Do not name files, folders, classes or CSS classes after other jewellers or reference sites. Do not add other companies' images, icons, copy or styles to the repository.
- Comments explain why a rule exists. Do not use them to record history or changes.

## Web app (`apps/web`)

| Folder | Contents | Example |
| --- | --- | --- |
| `app/` | Routes only. Next.js fixes the file names `page.tsx`, `layout.tsx`, `manifest.ts`. Name the default export `…Page` or `…Layout` | `app/shop/page.tsx` → `ShopPage` |
| `components/<feature>/` | React components grouped by feature: `layout`, `home`, `product`, `account`, `bag`, `shipping`, `staff`, `ui` | `components/product/product-card.tsx` → `ProductCard` |
| `lib/<feature>/` | Server actions, API access, types and helpers | `lib/staff/staff-actions.ts`, `lib/api/palace-api.ts` |
| `content/` | Static merchandising and navigation data edited by people, not code | `content/home-merchandising.ts` |
| `styles/` | Global stylesheets: `base.css`, `workspace.css` (staff and shared forms), `storefront.css` (`sf-` prefix) | |
| `public/images/` | `storefront/` for homepage photos with `credits.json`, `samples/` for local sample-catalog photos | |

- Files and folders use `kebab-case`. Components and types use `PascalCase`. Functions and variables use `camelCase`.
- Import through the `@/` alias, for example `@/components/ui/icon`, and do not use deep relative paths.
- Server actions are prefixed with their audience: `staffSignIn`, `customerSignIn`.
- Every photo in `public/images/storefront/` needs an entry in its `credits.json`.

## API (`apps/api`)

Packages are split by feature under `com.kuberangold.palace`:

| Package | Contents |
| --- | --- |
| `catalog` | `PublicCatalogController`, `StaffCatalogController`, `CatalogService`, `CatalogRepository`, `CatalogValidator`, and one record per data type |
| `staff` | `StaffSessionController`, `StaffSessionService`, `StaffAccountBootstrap` |
| `customer` | Sign-in (`CustomerSessionController`, `CustomerOtpService`, `CustomerSessionService`), KuberanGold linking (`CustomerLinkService`, `KuberanGoldLookupClient` and its fixture, HTTP and disabled clients), My Palace (`CustomerAccountController`), addresses, wishlist and the staff `StaffCustomerController` |
| `common` | Helpers shared across features, such as `TokenHashing` |
| `bag` | `BagController`, `BagService` (guest and customer bags, merge) |
| `shipping` | `DeliveryService` (the one PIN serviceability rule), `PublicDeliveryController`, `StaffShippingController`, `SyntheticDeliveryPinSeed` |
| `checkout` | `CheckoutQuoteController`, `CheckoutQuoteService` (versioned server quotes) |

- Use standard suffixes. `…Controller` handles HTTP only. `…Service` holds business rules and transactions. `…Repository` holds SQL. `…Validator` holds input rules.
- Request and response bodies that belong to one controller are nested records named `…Request` or `…Response`.
- Never rename or edit a Flyway migration after it has run anywhere. Add a new `V<n>__<what_changes>.sql` instead.
- Local catalog images must live under `/images/`, which `CatalogValidator` enforces.
