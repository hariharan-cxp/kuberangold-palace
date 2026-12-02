# Palace end-to-end implementation plan

Palace is a standalone online jewellery retailer. The first release takes a customer from browsing a published piece to receiving and tracking an order. Staff operate the catalog, shipping, payment reconciliation, fulfillment, and after-sales from Palace. The existing KuberanGold shop remains operational until Palace passes the cutover checks and the owner approves the switch.

## Phase status

| Phase | Status | Exit milestone |
| --- | --- | --- |
| 0 · Foundation | Implemented locally | Independent app, API, database, and branded homepage run locally |
| 1 · Catalog and storefront | Implemented for local review | Staff publish a two-size ring and shoppers see the right price and availability for each SKU |
| 2 · Accounts, bag, and shipping | Implemented for local review with synthetic linking and delivery rates | Verified customers retain their bag and can review a server-priced, serviceable delivery quote |
| 3 · Orders and payments | Planned | Gateway and KuberanGold wallet orders reconcile and reserve stock safely |
| 4 · Fulfillment and after-sales | Planned | Staff can dispatch, track, cancel, return, and refund under approved policies |
| 5 · Launch and legacy cleanup | Planned | Palace accepts new jewellery orders and historical KuberanGold records remain accessible |

Status reflects the local repository and handoff. Each phase below identifies review and launch work still required. [Phase 1 detailed plan](phase-1-implementation-plan.md) · [Phase 2 detailed plan](phase-2-implementation-plan.md) · [Account and checkout wireframes](phase-1-account-checkout-wireframes.md)

## Reference review

Public sites informed the customer experience. Staff workflows in this plan are Palace proposals based on the operations needed to support that experience.

| Reference | Public pattern reviewed | Palace application |
| --- | --- | --- |
| [Jos Alukkas](https://www.josalukkasonline.com/) · [Rings listing](https://www.josalukkasonline.com/gold-jewellery/ring) | Category browsing, ring purity and weight facets, product counts, and progressive loading | Use category-specific browse pages with data-backed facets. Use a dropdown beneath the nav and distinct, centered sign-in and signup forms |
| [Tanishq delivery](https://www.tanishq.co.in/delivery-information.html) · [Digital gold FAQ](https://www.tanishq.co.in/digigold/faq?lang=en) | Early PIN checks, order history and tracking, clear presentation of a balance-based payment choice | Check serviceability before checkout, show tracking in My Palace, and show the authorized amount at payment. Palace uses available KuberanGold Wallet funds. Tanishq documents digital-gold redemption |
| [Joyalukkas account and delivery FAQ](https://www.joyalukkas.in/contact-us) | Product-page PIN check, account order history and invoice copies, online payment options | Make order, invoice, and tracking actions easy to find, and show eligible payment methods during checkout |
| [Malabar product pricing](https://malabar191.malabargoldanddiamonds.com/product-detail-pricing.html) · [Track order](https://malabar191.malabargoldanddiamonds.com/checkorderstatus) | Itemized metal, stone, making and tax charges, invoice, tracking by order or shipment | Make approved price components readable and preserve them in the order snapshot. Show tracking details in the customer’s authorized order view |
| [Kalyan Jewellers and Candere](https://www.kalyanjewellers.net/kw/brands/buy-online-jewellery-candere.php) | Merchandising by occasion and curated bridal collections | Give staff editorial collections alongside product categories. Publish only collections backed by Palace inventory and approved content |
| [GRT retail capabilities](https://www.grtjewels.com/about-grt/offerings/) · [Product pricing example](https://www.grtjewels.com/jewellery/gold-jewellery/bangles-and-bracelets/chain-bracelets/glossy-interface-dew-drop-gold-bracelet-760a004449-1.html) | Product price breakup and distinct ready-to-ship, reserve and pickup journeys | Make SKU availability explicit. Use delivery for the first planned journey. Consider showroom pickup only after location-level stock and handoff rules are approved |
| [Lalithaa Jewellery FAQ](https://www.lalithaajewellery.com/faqs) | Explains how weight and value-addition charges affect what a customer pays | Label gross and net weight where available and clearly explain approved making or value-addition charges |

Use Palace-owned or approved photos, logos, fonts and copy. Keep the storefront light, the nav dropdown attached to the header, and account pages to one compact form card without product imagery. Keep merchandising claims, trust marks, offers and delivery promises tied to approved product facts and policies. The reference sites’ provider rules, prices, and service promises are their own.

## Ownership and integration

| Concern | System of record | Integration rule |
| --- | --- | --- |
| Customer account, verified mobile, Palace addresses, bags, wishlist and orders | Palace | Scope access by the authenticated Palace customer ID |
| Existing KuberanGold customer and linkage eligibility | KuberanGold | Use an authenticated server-to-server lookup of the Palace-verified mobile. Store the returned stable customer ID and link status in Palace |
| Digital gold and silver, KuberanGold Wallet balance and ledger | KuberanGold | Palace requests eligibility and payment status and records the authorized payment reference. KuberanGold posts ledger debits and credits |
| Catalog, stock, retail pricing, shipping, order and fulfillment state | Palace | Compute prices and stock server-side. Snapshot the accepted quote, recipient, address, and money amounts against the Palace order |
| Gateway transaction and carrier scan | External provider | Authenticate callbacks and reconcile against the corresponding Palace attempt or shipment |

Palace signup creates a Palace account only. Matching is attempted automatically after Palace verifies the phone. A match, confirmed no-match, and lookup failure have separate outcomes. A failure permits the Palace account to remain usable and leaves matching pending for a safe retry. Resolve number change, reassignment, inactive accounts, and existing links before enabling wallet payment. Bind payments to stable IDs and fresh authorization. Keep systems on separate databases.

## Phase 0 · Foundation

**Current baseline.** React and Next.js web app, JDK 25 Spring Boot API, independent PostgreSQL initialized with Flyway, Palace brand kit, and a storefront homepage. Local endpoints are web port 3001, API port 8081 and PostgreSQL port 5434. [Local setup](../README.md) · [Naming and code conventions](conventions.md)

1. Maintain one documented startup path for local development. Validate that a fresh Palace database migrates to the current schema and an existing database upgrades without modifying applied migrations.
2. Define staging and production configuration for secrets, public origin, callback URLs, health checks, logs, backups, API binding and service accounts. Keep the production OTP posture separate from local preview settings.
3. Establish the web build, API verification and migration checks in CI. Record supported runtimes and document restore and rollback procedures for each environment.
4. Maintain the Palace brand asset and photo inventory. Confirm usage approval for any assets selected for production.

**Exit checks.** A fresh local setup serves the homepage and API health endpoint. Existing Palace data survives a migration. Before launch, stage a deploy and restore a backup into an isolated environment.

## Phase 1 · Catalog and storefront

**Current baseline.** The Palace catalog and staff workspace run locally. The sample ring covers distinct sizes, SKUs, prices and stock. [Detailed Phase 1 implementation plan](phase-1-implementation-plan.md)

1. **Catalog model.** Represent product designs, sellable SKU variants, categories, collections, media, material, purity, size, weight and approved price breakdown. Apply stable SKU identifiers, consistent units, and explicit draft, published and archived states. Use fixed INR SKU prices for the approved synthetic review slice.
2. **Staff workflow.** Provide catalog dashboard queues, name and SKU search, product editing, saved preview, publish and archive. Record price, stock and publication changes with actor, timestamp and reason. Protect concurrent stock edits and keep historical SKU records.
3. **Customer browsing.** Connect homepage, nav, category and collection pages. Support URL-backed search and filters, sort, counts and paging. On product detail show photos, selected variant, price, specifications and real availability. Show only filters the catalog can support.
4. **Production catalog review.** Confirm launch categories, sourcing, usable photography, product data, tax and pricing rules, and what public claims are supported. Assess whether fixed pricing remains appropriate or rates need an approved update and quote policy.

**Exit checks.** Draft and archived products stay private. The published sample appears in the right category and collection. Two variants show the correct price and stock. Staff updates reject invalid or stale data. Mobile and desktop flows work via keyboard and pointer.

## Phase 2 · Customer account, bag and shipping

**Current baseline.** Implemented for local review: OTP sign-in and signup, automatic KuberanGold linking with matched, no-match, ineligible, conflict and retryable outcomes (synthetic fixture), My Palace, saved addresses, wishlist, guest and customer bags with merge on sign-in, staff delivery PIN codes with history, one PIN serviceability check for product pages, bag and checkout, and a versioned server-priced checkout review. The copyable OTP toast is still controlled by `DEVELOPMENT_OTP_PREVIEW_ENABLED` and production still blocks development delivery. [Phase 2 plan and decisions](phase-2-implementation-plan.md) · [Local review](../README.md#phase-2-review-accounts-bag-shipping-and-checkout-review)

1. **Identity and account linking.** Confirm production SMS provider, retry, rate-limit and recovery policy. Verify the phone before matching. Define the lookup contract, authorization, minimum response data, stable ID and eligibility conditions with KuberanGold. Handle duplicate links, transient outages, inactive customers, changed and recycled numbers. Show a linked-account acknowledgement after a confirmed match. Enable payment messaging when its capability is available.
2. **My Palace.** Add profile, saved addresses and wishlist. Keep customer account and staff sign-in separate. Show the most useful current customer action. Add order history and invoice entry points when their data exists. Validate address fields and define ownership and deletion behavior.
3. **Bag.** Let guests add and edit SKU quantities and return to the bag. Define an explicit merge policy when signing in. Clear account-scoped views on sign-out and prevent cross-account leakage. Recheck current availability and prices on every checkout review. Explain changed, archived and unavailable items and let the shopper adjust the bag.
4. **Shipping.** Give staff a PIN coverage and fee workspace with validation, precedence, audit history, and activation. Define serviceability, available methods, default coverage and fallback. Use the same service from product, bag and checkout. Keep carrier estimates and public commitments subject to approved policy.
5. **Checkout quote.** Accept address, delivery selection and bag. Compute server-side SKU totals, applicable taxes, shipping and expiry using exact arithmetic, and return a versioned quote. Explain fee, stock and price changes and require explicit acceptance of a new total. Prepare the transition to payment for Phase 3.

**Exit checks.** Exercise matched, unmatched, inactive and temporarily unavailable linking outcomes, including repeat sign-in. Verify OTP flag off, cooldown, expiration, replay and production blocking. Verify guest bag merge, account ownership, changed SKU price, unsupported PIN, disabled PIN, and fee changes between checks. The customer can reach an authoritative review total.

**Open production decisions.** Live SMS provider and policies; the KuberanGold lookup endpoint, service credential and eligibility rules (the HTTP client is built, KuberanGold's side is not); number reassignment handling for conflicts; live delivery coverage and fees; the GST treatment (prices are treated as tax-inclusive until confirmed); and staff roles for shipping changes. Address fields, merge rule, PIN precedence, quote expiry and guest checkout were approved as recommended (D5–D8, D12, D13).

## Phase 3 · Orders, inventory reservations and payments

1. **Order lifecycle.** Convert the accepted quote into an order exactly once per idempotency key. Save an immutable snapshot of item names, SKUs, amounts, fee, recipient and address. Keep order, payment and fulfillment statuses separate. Design pending, paid, expired, rejected and uncertain outcomes and their permitted transitions.
2. **Stock.** Recheck and reserve SKU stock in a database transaction. Define reservation expiry and atomic release for failed, expired and abandoned attempts. Commit stock according to the approved paid-order policy. Resolve two checkouts competing for the last unit.
3. **Gateway.** Implement the chosen provider’s sandbox integration. Verify callback authenticity and expected amount and currency. Record each attempt, provider reference and callback event. Handle duplicated, delayed and out-of-order callbacks and reconcile uncertain results before retrying payment.
4. **KuberanGold Wallet.** Show eligible linked customers the available INR balance and amount to authorize. Revalidate identity, eligibility and balance at debit. Send Palace order and payment attempt keys to KuberanGold. KuberanGold posts the debit idempotently. Palace records its reference, queries by that reference when status is unclear and handles insufficient balance without committing stock or marking paid. A displayed wallet balance is informational until authorization succeeds.
5. **Customer and staff views.** Show order acknowledgement, payment state and order history. Provide a payment exception queue, gateway and wallet reconciliation views, and permission-gated audit actions. Avoid exposing provider internals or unrelated KuberanGold data to customers.

**Exit checks.** Exercise both sandbox payment paths, duplicate callbacks, timeout after debit, insufficient wallet balance, changed quote, expired reservation and concurrent last-unit purchase. Prove each successful attempt records a single debit or charge and links to exactly one Palace order. Verify fulfillment cannot start before payment confirmation.

**Open decisions.** Gateway, wallet authorization and settlement, payment eligibility, split payment, quote and reservation expiry, debit timing, tax and invoice treatment, and reconciliation ownership.

## Phase 4 · Fulfillment and after-sales

Status: built for local review on synthetic data (2 December 2026). See the [Phase 4 plan](phase-4-implementation-plan.md) for the decisions, what was built and what the owner and accountant still need to confirm.

1. **Staff workspace.** Add permission-scoped queues for payment exceptions, ready to pack, ready to dispatch, delayed shipments and returns. Provide order detail with payment and stock references, shipment details, and permitted next actions.
2. **Pack and dispatch.** Define pack checklist, dispatch confirmation, tracking or airway bill, carrier and expected dates. Record ship and delivery events with reliable sources. Support manual fallback and reconcile repeated or out-of-order carrier events. Make shipment and address changes follow the approved lifecycle.
3. **Customer experience.** Show timeline, tracking link, invoice download and order support from an owned order page. Notify customers on approved milestones. Restrict invoice access and retain the invoice against the financial snapshot.
4. **Exceptions.** Define cancellation, undeliverable shipment, damage, return, exchange and refund flows under approved policy. Record inspections, inventory dispositions, refund amount, destination and actor. Use idempotent gateway refunds or KuberanGold wallet credits referencing the original attempt. Reconcile late provider results against Palace and expose any unresolved work to staff.
5. **Operational reporting.** Surface order counts, payment exceptions, fulfillment state and pending refunds. Record access to sensitive operations and document support handoff and escalation.

**Exit checks.** Staff can pack and dispatch a paid order. Customer sees tracking and invoice. Verify cancellation before and after the allowed cutoff, simulated carrier exceptions, and successful, failed and repeated refunds against both payment methods. Prove an unauthorized customer cannot read an order or invoice.

**Open decisions.** Carrier and service level, shipment and notifications policy, insurance and delivery claims, return eligibility, invoice publication, refund timing and destinations, and whether showroom pickup is ever offered.

## Phase 5 · Launch, cutover and legacy cleanup

1. **Readiness.** Approve catalog, legal and customer copy, production SMS and payment configuration, shipping coverage, secrets, HTTPS, backups, reconciliation, monitoring and runbooks. Run the staged acceptance matrix with synthetic data and get owner sign-off.
2. **Open orders and history.** Inventory legacy active orders, unresolved payments, returns and the staff teams that own them. Confirm whether they finish in KuberanGold or move with reconciled records. Preserve old order and ledger references, stock and payment evidence, and audit access.
3. **Launch.** Verify the Palace site, payment providers and operational queues. Switch new jewellery shopping traffic and disable new orders in the old shop. Keep compatible review paths for historical orders. Track duplicates, payment errors, missing shipment updates and support volume during the rollout.
4. **Rollback.** Define who can pause new orders, the conditions that trigger rollback, and how accepted Palace orders and provider callbacks continue reconciling. Preserve payment and inventory records already posted. Reopen a sales channel only after ownership of new orders is clear.
5. **Cleanup.** After cutover approval and resolution of open orders, retire KuberanGold’s public shop and checkout, staff jewellery catalog and shipping screens, obsolete order mutations and supporting navigation. Retain authorized history and preserve digital trading, holdings and wallet operations.

**Exit checks.** All new jewellery orders start in Palace. Existing orders have a traceable owner and reconciliation path. Historical records remain accessible. Exercise rollback and confirm both applications still pass their critical smoke checks.

## End-to-end acceptance matrix

| Scenario | Expected outcome |
| --- | --- |
| Guest browses, bags a variant, signs in and pays through the gateway | Bag survives sign-in, quote is revalidated, a single charge maps to the Palace order, and the customer can track delivery |
| Verified number matches KuberanGold and customer chooses Wallet | Link is bound to the stable customer ID, customer sees the authorized INR amount, debit posts once, and Palace records the payment reference |
| Verified number has no match or lookup is temporarily unavailable | Palace account can be used. Wallet is offered only after a confirmed eligible match. A failed lookup can recover |
| Price, PIN fee or availability changes before payment | Customer sees the change and confirms a fresh quote. Payment uses the accepted total |
| Competing checkouts, duplicate callback or lost response | Stock remains consistent, payment settles once, and the order is recoverable by reference |
| Staff dispatches an order and a customer requests an eligible return | Shipment timeline is visible, and refund and inventory disposition reconcile once |
| Launch encounters a provider incident | New order intake can be paused while existing orders and provider events continue to reconcile |

## Next implementation slice

Phase 2 is ready for local review. Before Phase 3, agree the KuberanGold lookup endpoint and credential with the KuberanGold team, confirm live delivery rates and the tax rule, then start order placement and payments from the accepted checkout quote.
