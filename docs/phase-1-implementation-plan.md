# Phase 1 · Palace catalog and product journey

**Status:** Approved and implemented for local review.

## Outcome

A Palace staff member can create a jewellery design, give it two separately stocked sizes, preview it, and publish it. A visitor can navigate from the Palace homepage to the catalog and product, choose a size, and see that size’s price and availability. A ring with two sizes, including one temporarily unavailable size, is the first end-to-end example.

The current baseline is a React homepage, a Spring Boot health endpoint, and an independent Palace PostgreSQL schema initialized by Flyway. Phase 1 adds the minimum authenticated staff workspace needed to operate the catalog.

## Screens and design

| Screen | Phase 1 behavior |
| --- | --- |
| Homepage | Keep the Palace visual identity and campaign-led layout. Connect relevant category and collection navigation to the new browse pages |
| Catalog | Display published products in a responsive grid with search, category and metal filters, and collection browse. Keep filter state in the URL |
| Product detail | Show photography, description, purity, weight, size choices, SKU-specific price and stock state, and an approved price breakdown when available |
| Staff sign-in and dashboard | Use Palace staff credentials and show links and counts for drafts, published items, and products needing stock attention |
| Staff catalog | Search by product name or SKU, filter by category and publication state, and open the product editor |
| Product editor | Organize the form into details, media, variants and pricing, stock, and publication. Preview drafts within the staff workspace |
| Collections | Manage collection name, slug, featured image, and the ordering of published products |

Use Palace’s wine and ivory palette, product-led photography, and responsive typography. Use the public reference shops for information hierarchy, including Malabar and GRT’s product price breakdowns and Jos Alukkas and Kalyan’s category and occasion navigation. Sketch **My Palace**, the linked wallet card, and both checkout views during this phase so navigation and terminology fit the eventual journey. These sketches are design deliverables. Phase 2 adds the bag, PIN check, and customer sign-in. Phase 3 adds payment.

Public routes proposed for the first slice are `/shop`, `/shop/[slug]`, and `/collections/[slug]`. Product pages link back to browsing during this phase. The staff workspace starts at `/staff`, with a dedicated `/staff/sign-in` route.

## Data and rules

- **Product and variant:** Store the design, category, description, slug, and media on the product. Store a unique stable SKU, size, purity, applicable weights, selling price, and stock on each sellable variant. Validate positive weights, stock quantities, and publishable prices on the API. Model optional stone details only where the launch catalog needs them.
- **Pricing:** Propose staff-entered INR prices by SKU for this slice. Use exact decimal arithmetic. Where approved, store display components and require them to match the selling price. Confirm which components, if any, should be shown with synthetic products. Rate-driven pricing and final tax treatment are release decisions.
- **Availability:** Staff record stock adjustments with an actor, timestamp, and reason. Public pages expose availability. Order reservations begin with authoritative checkout and payment work.
- **Publication:** Use draft, published, and archived states. Publish requires a category, approved media and alt text, and at least one complete sellable SKU. Allow a published SKU to show as out of stock. Keep draft previews authenticated. Public catalog and product reads filter by publication on the server.
- **Access:** Require staff authorization for every catalog write and draft read. Use server-side sessions, CSRF protection on mutations, and shared validation on the API. Audit product publication, price changes, and stock adjustments. Use synthetic product data and development staff bootstrap credentials supplied at runtime.
- **Schema:** Add forward-only Flyway migrations to the Palace database. Use distinct Palace records for staff, products, variants, media, categories, collections, stock adjustments and catalog activity. Keep this slice independent of KuberanGold data.

## Implementation sequence after approval

1. **Confirm scope and design.** Agree on the first product, the fixed-price proposal, and the initial categories. Review desktop and mobile sketches for the catalog, product detail, staff editor and dashboard, plus the account and checkout concepts.
2. **Build the protected catalog foundation.** Add migrations, a staff bootstrap flow and session boundary, catalog validation, stock adjustments, publication rules, and public read endpoints. Define API payloads and error states alongside the screens.
3. **Build the staff journey.** Create the staff navigation, product list and editor, variant and stock controls, collections and draft preview. Use the same product read model for preview and public rendering where practical.
4. **Build the public journey.** Add browse, filters, collection and product detail routes. Link them from the homepage. Make media, selected SKU price, size, and availability clear on desktop and mobile.
5. **Verify and review.** Seed the synthetic ring through the supported workflow, exercise draft through archive, and capture the customer and staff views for sign-off. Document local startup and the phase handoff.

## Acceptance checks

- An authenticated staff user creates a ring with two sizes, distinct SKUs, different prices and stock, and at least one product photo. An unauthenticated user cannot access the editor, staff endpoints, or draft preview.
- A draft is absent from public search and collection results and unavailable by direct URL. After publishing, the product appears in its assigned category and collection. Archiving removes public access.
- Selecting each size displays its correct price and availability. The zero-stock size is clearly marked. Stock edits and price changes are attributable to a staff user.
- An invalid price, duplicate SKU, negative stock, or incomplete publication fails with actionable feedback. Concurrent staff edits cannot silently overwrite a newer inventory change.
- Search and filters work from a shared URL. The product and staff forms are usable with keyboard and at mobile and desktop widths. The web production build, API tests, and Flyway migration check pass.
- The review includes a linked-customer mockup showing the available KuberanGold INR balance, a Palace-only gateway mockup, and the first-link message. Customer linking, wallet debits, live payments, shipping configuration, fulfillment and KuberanGold cleanup are assigned to later phases.

## Review references

- [Local setup and catalog walkthrough](../README.md#phase-1-catalog-review)
- [My Palace and checkout wireframes](phase-1-account-checkout-wireframes.md)
- Sample product `/shop/palace-sample-gold-ring` in the local review database. Size 12 shows ₹24,000 and in-stock availability. Size 14 shows ₹26,000 and out-of-stock availability.
