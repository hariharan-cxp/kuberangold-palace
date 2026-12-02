# Kuberangold Palace handoff

Read [AGENTS.md](AGENTS.md) and the [implementation overview](docs/implementation-plan.md) first. This repository is `mychits/kuberangold-palace`. Its sibling `mychits/kuberangold` is the existing digital gold and silver platform.

## What we are building

Palace is a standalone jewellery store with its own storefront, staff workspace, customer profiles, catalog, SKU stock, shipping, payments, orders and fulfillment. Build the complete Palace purchase flow before retiring the old KuberanGold jewellery shop. Preserve historical orders and ledger records during cutover. KuberanGold continues to own digital trading, holdings and the INR wallet.

After Palace verifies a mobile number by OTP, automatically link an eligible matching KuberanGold customer through an authenticated backend API. Store the stable KuberanGold customer ID in Palace. A Palace signup creates only a Palace profile. A linked customer should see a message that they can use available KuberanGold INR Wallet funds for eligible Palace purchases once wallet payment is ready. Palace-only customers use the payment gateway. KuberanGold owns wallet authorization, debit and ledger. Palace records the payment reference against its order.

## Current state

- Phase 1 is implemented for local review. Staff can sign in, manage products and collections, set SKU prices and stock, preview drafts, and publish or archive products. The public catalog supports browse, search, sorting and filters. The local database has a synthetic gold band with two sizes.
- Phase 2 has started with local Palace customer mobile OTP, customer sessions, sign-out, and a basic My Palace page. Separate sign-in and signup pages share OTP verification. Live SMS, automatic KuberanGold linking, saved addresses, wishlist, bag, PIN shipping and authoritative checkout quotes are pending.
- Phase 3 adds order placement and stock reservations, gateway payment and wallet payment. Full wallet or full gateway payment is the first-release proposal. Split payments, authorization, debit timing, reconciliation and refunds still require decisions.
- Phase 4 adds fulfillment and after-sales. Phase 5 cuts over new jewellery orders and retires the old KuberanGold shop workflow after the open-order plan is approved.
- At handoff, Palace has uncommitted implementation and design changes. Inspect `git status --short` before editing. Preserve the current working tree and use the owner’s next request to determine scope.

## Design direction

The storefront follows Jos Alukkas for page hierarchy and shopping interactions only. It uses Palace's logo, copy and its own neutral palette: white, warm greys and one gold accent, with Cormorant Garamond headings and Nunito Sans body text, both OFL. Do not copy another jeweller's photos, product names, icons, copy or brand identity. In December 2026 the owner had the scraped reference assets removed.

- Follow [the naming and code conventions](docs/conventions.md). Routes are in `apps/web/app`, components in `components/<feature>`, data access and actions in `lib/`, editable merchandising in `content/`, and styles in `styles/` (`storefront.css` uses the `sf-` prefix). The API is split into `catalog`, `staff`, `customer` and `common` packages.
- The header has a top service bar, a logo with full-width search, and Stores, Wishlist, Bag and Account actions. Below that is a category bar whose mega menu opens directly under the navigation, with a slide-in drawer on mobile. Keep the footer light.
- Homepage hero and shop banner photos are from Unsplash (owner-supplied); other homepage photos are openly licensed Wikimedia Commons images. All are in `public/images/storefront/`, assigned in `content/home-merchandising.ts` so that no photo repeats. Credits are in `public/images/storefront/credits.json` and shown on `/credits`. Add a credit for every new photo. Replace these with Palace product photography before launch.
- Homepage products and prices in `home-merchandising.ts` are synthetic, for local review. Listing and product pages use the Palace catalog API.
- Sign-in and signup use one compact centered card with Sign in and Create account tabs on a light background, using the existing mobile OTP flow. Keep product images and split layouts out of the auth screens.
- The owner must confirm the service statements in `content/service-highlights.ts` before launch.
- See the [Phase 1 plan](docs/phase-1-implementation-plan.md) and [account and checkout wireframes](docs/phase-1-account-checkout-wireframes.md).

## Local setup and verification

Palace uses Next.js and React in `apps/web`, Spring Boot on Java 25 in `apps/api`, and its own PostgreSQL database managed by Flyway. The Docker Compose project is `kuberangold-palace`. PostgreSQL is on loopback port `5434`, the API on `8081`, and the frontend on `3001`. See [README.md](README.md) for startup commands and staff bootstrap. Keep credentials in the ignored Palace `.env`.

The development toast follows KuberanGold’s `DEVELOPMENT_OTP_PREVIEW_ENABLED` flag. Palace also requires `PALACE_CUSTOMER_CONSOLE_OTP_ENABLED=true` for the local delivery path. Both default to false and production blocks development delivery. The toast dismisses after successful copy or expiry. Turning preview off omits the code from the API response and leaves local console delivery available when enabled.

Run the Next.js production build for UI changes. For API changes, compile with Maven and exercise the affected flow against Palace’s local database. Verify the browser behavior when changing customer-facing controls. Use synthetic data for local review.
