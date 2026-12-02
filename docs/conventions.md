# Palace naming and code conventions

Name a file and its main export after what it does in Palace. Do not name it after its appearance, an implementation detail, or a reference website. A new developer should be able to guess a file's path from the feature it belongs to.

## General rules

- Use business terms consistently. In Palace, **stock** means SKU inventory and changes only through `StockService.move`, which records a stock movement; a **vendor** is a supplier and a **stock receipt** (KP-GRN) is goods received from one; **product** is a catalog item with one or more **variants** (SKUs), and a **collection** is an editorial grouping of products. Do not reuse these words for anything else.
- Keep one main component, class or record per file, and name the file after it.
- Do not name files, folders, classes or CSS classes after other jewellers or reference sites. Do not add other companies' images, icons, copy or styles to the repository.
- Comments explain why a rule exists. Do not use them to record history or changes.

## Web app (`apps/web`)

| Folder | Contents | Example |
| --- | --- | --- |
| `app/` | Routes only. Next.js fixes the file names `page.tsx`, `layout.tsx`, `manifest.ts`. Name the default export `…Page` or `…Layout`. Staff routes sit in two route groups: `app/staff/(workspace)` (the shell with sidebar) and `app/staff/(auth)` (sign-in and password, centred card) | `app/shop/page.tsx` → `ShopPage` |
| `components/<feature>/` | React components grouped by feature: `layout`, `home`, `product`, `account`, `bag`, `checkout`, `order` (invoice and credit note documents), `shipping`, `staff` (module forms), `workspace` (the staff design system: shell, data table, filters, forms, dialogs, toasts, Active switch), `ui` | `components/product/product-card.tsx` → `ProductCard` |
| `lib/<feature>/` | Server actions, API access, types and helpers | `lib/staff/staff-actions.ts`, `lib/api/palace-api.ts` |
| `content/` | Static merchandising and navigation data edited by people, not code | `content/home-merchandising.ts` |
| `styles/` | Global stylesheets: `base.css`, `workspace.css` (customer account forms), `staff.css` (staff workspace, `ws-` prefix), `storefront.css` (`sf-` prefix) | |
| `public/images/` | `storefront/` for homepage photos with `credits.json`, `samples/` for local sample-catalog photos | |

- Files and folders use `kebab-case`. Components and types use `PascalCase`. Functions and variables use `camelCase`.
- Import through the `@/` alias, for example `@/components/ui/icon`, and do not use deep relative paths.
- Server actions are prefixed with their audience: `staffSignIn`, `customerSignIn`.
- Every photo in `public/images/storefront/` needs an entry in its `credits.json`.
- Every staff module uses the four page patterns in [the workspace redesign plan](staff-workspace-redesign-plan.md): `page.tsx` (list), `new/`, `[id]/` (view) and `[id]/edit/`. Build them from `components/workspace/` rather than new markup, and put status labels and tones in `lib/staff/status.ts`.
- Staff icons come from `lucide-react`.

## API (`apps/api`)

Packages are split by feature under `com.kuberangold.palace`:

| Package | Contents |
| --- | --- |
| `catalog` | `PublicCatalogController`, `StaffCatalogController`, `CatalogService`, `CatalogRepository`, `CatalogValidator`, and one record per data type |
| `staff` | Sign-in and permission checks (`StaffSessionController`, `StaffSessionService`, `StaffPermission`, `StaffMember`), roles and team (`StaffAccessController`, `StaffRoleService`, `StaffTeamService`), and `StaffAccountBootstrap` |
| `customer` | Sign-in (`CustomerSessionController`, `CustomerOtpService`, `CustomerSessionService`), KuberanGold linking (`CustomerLinkService`, `KuberanGoldLookupClient` and its fixture, HTTP and disabled clients), My Palace (`CustomerAccountController`), addresses, wishlist and the staff `StaffCustomerController` |
| `common` | Helpers shared across features, such as `TokenHashing` |
| `bag` | `BagController`, `BagService` (guest and customer bags, merge) |
| `shipping` | `DeliveryService` (the one PIN serviceability rule), `PublicDeliveryController`, `StaffShippingController`, `SyntheticDeliveryPinSeed` |
| `checkout` | `CheckoutQuoteController`, `CheckoutQuoteService` (versioned server quotes) |
| `order` | `CustomerOrderController`, `OrderService` (place from a quote, reserve stock, expire, release for packing), `OrderExpiryJob`, `CustomerOrder`, `OrderSummary`; Staff → Orders (`StaffOrderController`, `StaffOrderService`, `StaffOrderRow`); `FulfilmentService` (pack, dispatch, delivery updates), `CancellationService`, `ReturnService` and `StaffReturnController` |
| `payment` | `CustomerPaymentController`, `PaymentService` (attempts, idempotency, callbacks), `TestGatewayController` and `TestGatewaySettings` (local gateway, signed callbacks), `TestCard`, `NetBankingBank`, `Payment`; Manual payment review (`StaffPaymentController`, `ManualPaymentReviewService`, `ManualPaymentReview`); KuberanGold Wallet (`WalletPaymentService`, `KuberanGoldWalletClient`); refunds (`RefundService`, `Refund`, `StaffRefundController`, `TestGatewayRefunds`) |
| `invoice` | `InvoiceService`: tax invoices issued at dispatch and credit notes, each a frozen snapshot |
| `settings` | `StaffSettingsController`, `PalaceSettingsService` (Admin-edited store settings with history, including seller details for invoices), `ManualPaymentDetails` |
| `vendor` | `StaffVendorController`, `VendorService`, `Vendor` (suppliers; deactivated, never deleted) |
| `stock` | `StaffStockController`, `StockService` (the stock ledger: receipts, adjustments and, later, order reservations), `StockLevel`, `StockMovement`, `StockReceipt` |

- Use standard suffixes. `…Controller` handles HTTP only. `…Service` holds business rules and transactions. `…Repository` holds SQL. `…Validator` holds input rules.
- Request and response bodies that belong to one controller are nested records named `…Request` or `…Response`.
- Never rename or edit a Flyway migration after it has run anywhere. Add a new `V<n>__<what_changes>.sql` instead.
- Local catalog images must live under `/images/`, which `CatalogValidator` enforces.
