# Staff Overview redesign plan

Status: **built** (2 December 2026). The owner approved O1–O3 and left out O4. Differences from the plan:

- Recent activity shows the latest **5** events, not 10, so it lines up row for row with Recent stock receipts. Automatic events (expired orders, replaced checkouts, payment started) are left out of it.
- Recent orders is a list like the other three cards (order number, customer and time, total, status) instead of a table, so both cards in each pair have equal height and their rows line up. Every row is 64 px.
- Low stock and Recent stock receipts are both shown to roles that can see them; neither replaces the other.
- `scripts/overview-check.mjs` covers the counts, waiting times, activity, roles, midnight IST cases and a failed section. It uses local `psql` with the `.env` connection when available, so a stuck Docker CLI can't hang it.

The Overview at `/staff` is the first page every staff member sees. It should answer three questions in this order: *what needs me now*, *how is today going*, and *what just happened*. The page may scroll. An Admin sees everything; other roles see only their own areas, always in the same places.

## 1. What we learned from reference products

| Product | What its home page does | What we take |
|---|---|---|
| [Shopify Home](https://help.shopify.com/en/manual/shopify-admin/shopify-home) | A metrics strip (four numbers, chosen per user), then **order tasks** grouped by type with a count each (orders to fulfil, payments to capture, return requests, high-risk orders). Task cards can't be dismissed. Staff need a Home permission. | A short number strip at the top; tasks grouped by type with counts that open the filtered list; tasks are never hidden. |
| [Shopify app home guidance](https://shopify.dev/docs/apps/design/user-experience/app-home-page) and [layout guidance](https://shopify.dev/docs/apps/design-guidelines/layout) | Home should give quick statistics, status updates and things you can act on now. A dashboard uses **equal-width two-column** cards; each card is its own section with a heading; actions go in the card header. | Equal two-column rows below the tasks; a heading and one header action per card. |
| [Zoho Inventory dashboard](https://www.zoho.com/inventory/help/getting-started/dashboard.html) | **Pending actions** in groups: Sales (to be packed, to be shipped, to be delivered, to be invoiced), Purchases (to be received), Inventory. Each count opens its list. **Recent activities**: the latest records with links. **Receive history**: latest purchase receipts. | Grouped pending-action cards (Orders, Payments & refunds, Returns, Inventory); a recent activity feed; recent stock receipts. |
| [WooCommerce Home](https://woocommerce.com/document/home-screen/) | A stats overview (label, value), an **activity panel** with Orders to fulfil, Stock (low or out of stock) and Reviews, and store management shortcuts. | Low stock as its own panel; shortcuts in the header. |
| [Stripe Dashboard Home](https://docs.stripe.com/dashboard/basics) | Analytics widgets plus important notifications that need attention (unresolved disputes, verifications). | Exceptions are shown above routine work. |
| [Square Dashboard](https://www.square.com/help/us/en/article/5183-square-dashboard-overview) | A Home page with today's sales and payment types; detailed numbers live in Reports. | Today's numbers on Overview; analysis in a separate Reports or Analytics module. |
| Jewellery ERPs (for example [RG Jewelery for Odoo](https://apps.odoo.com/apps/modules/19.0/rg_jewelery_management_system), [Joolet](https://joolet.com/)) | Metal rates, stock by purity and weight, repairs and karigar work on the dashboard. | Show purity and weight on stock rows. Palace has no metal-rate, repair or karigar data yet, so these stay out. |
| Dashboard guidance ([TechTarget](https://www.techtarget.com/data-technologies/tip/10-dashboard-design-principles-and-best-practices), [Domo](https://www.domo.com/learn/article/dashboard-design-examples-best-practices)) | Operational dashboards show the current state, not trends. Keep about three to seven headline numbers. Use one accent colour and muted greys; too much colour is a common mistake. | Four headline numbers; colour only on counts above zero; trends go to Analytics. |

## 2. Rules for this page

1. **Fixed layout per role.** A role always sees the same cards and rows in the same places. Data changes the numbers and colours, never the layout. Zero is shown as a quiet 0.
2. **Act first, then today, then history.** Tasks come before today's numbers in importance, but sit just below a slim number strip, as in Shopify.
3. **Every number opens the list it counts**, with the same filter, so the two always agree.
4. **No charts or comparisons.** Trends, "vs yesterday", top products and sales breakdowns belong in a future Analytics page.
5. **Calm by default.** Neutral cards. Red only for exceptions (failed refunds, delivery problems, out of stock), amber for waiting work, and only when the count is above zero. Every coloured count has a text label, so colour is never the only signal.
6. **Permissions on the server.** A role that can't open a module receives neither its counts nor its records.
7. **Failure is visible.** A section that can't load says so ("Couldn't load"); it never shows 0.

## 3. Page layout

### Laptop (Admin, every section)

```
Good evening, Admin                                         [+ Add product] [Record stock receipt]
Admin · Wednesday, 2 December 2026

┌ Orders placed ──┐┌ Payments confirmed ┐┌ Amount confirmed ─┐┌ Orders delivered ┐   ← A. Today (4 equal cards)
│ 23              ││ 4                  ││ ₹73,532.00        ││ 1                │
│ since midnight  ││ since midnight     ││ since midnight    ││ since midnight   │
└─────────────────┘└────────────────────┘└───────────────────┘└──────────────────┘

To do                                                                    12 open   ← B. To do (4 area cards)
┌ Orders ───────────────┐┌ Payments & refunds ──┐┌ Returns ─────────────┐┌ Inventory ───────────┐
│ Ready to release   5 ›││ Payments to verify 5›││ Return requests   3 ›││ SKUs out of stock 5 ›│
│   oldest 2 h          ││   oldest 1 day      ││   oldest 3 h         ││ Low stock SKUs    2 ›│
│ Ready to pack      5 ›││ Refunds failed    7 ›││ Returns to inspect 2›││ Draft products    6 ›│
│ Ready to dispatch  5 ›││ Refunds needed    2 ›││                      ││                      │
│ Delivery problems 16 ›││                      ││                      ││                      │
└───────────────────────┘└──────────────────────┘└──────────────────────┘└──────────────────────┘

┌ Recent orders ─────────────── View all ┐┌ Low stock ──────────────────── View all ┐   ← C. two equal columns
│ KP-ORD-000150 · Meera Rao · ₹20,036 ●  ││ Signature Woven Bangle · 22K · 3.9 g  1  │
│ … 5 rows                               ││ … up to 5 SKUs                           │
└────────────────────────────────────────┘└──────────────────────────────────────────┘

┌ Recent activity ────────────────────────┐┌ Recent stock receipts ──────── View all ┐   ← D. two equal columns
│ 6:02 pm  KP-ORD-000150 dispatched · Ravi ││ KP-GRN-000004 · Chennai Gold · 8 units  │
│ 5:58 pm  KP-ORD-000149 payment confirmed ││ … 5 receipts                            │
│ … 5 events                               ││                                         │
└──────────────────────────────────────────┘└─────────────────────────────────────────┘
```

### Tablet and phone

One column in this order: header, Today (2 × 2 cards), To do (one area card per row), Recent orders, Low stock, Recent activity, Recent stock receipts. Shortcut buttons wrap under the greeting.

## 4. Sections in detail

### A. Today (four equal stat cards)

| Card | Counts | Time | Permission | Link |
|---|---|---|---|---|
| Orders placed | Orders by `placed_at` | Since 00:00 IST | `orders.view` | None (no date filter on Orders yet) |
| Payments confirmed | Successful order payments by `settled_at`, excluding late payments flagged for refund | Since 00:00 IST | `orders.view` | None |
| Amount confirmed | Sum of those payments, exact decimal from the API | Since 00:00 IST | `orders.view` | None |
| Orders delivered | Orders by `delivered_at` | Since 00:00 IST | `orders.view` | None |

A label under each number says "since midnight". There are no comparisons. Roles without `orders.view` don't see this row.

### B. To do (four area cards, as chosen)

Each row: label, count pill, chevron, and a small **"oldest …"** age when the count is above zero, so staff can see how long the oldest item has waited. Card header: area name and "N open" or "Clear".

| Area | Row | Definition (same as the destination list) | Waiting since | Permission | Opens |
|---|---|---|---|---|---|
| Orders | Ready to release | Paid, not released | Payment confirmed | `orders.view` (view only without `orders.release`) | Orders › Ready to release |
| | Ready to pack | Released, packing | `released_at` | `orders.view` (view only without `orders.fulfil`) | Orders › Ready to pack |
| | Ready to dispatch | Packed | `packed_at` | `orders.view` | Orders › Ready to dispatch |
| | Delivery problems | Delivery failed or past expected date | Expected date | `orders.view` | Orders › Delivery problems |
| Payments & refunds | Payments to verify | Manual payments with no decision | `submitted_at` | `payments.approve` | Payments › Awaiting verification |
| | Refunds failed | Refunds with status failed | `updated_at` | `orders.view` | Refunds › Failed |
| | Refunds needed | Late payments with an unrefunded balance | `settled_at` | `orders.view` | Refunds › Refund needed |
| Returns | Return requests | Status requested | `requested_at` | `orders.view` | Returns › Requested |
| | Returns to inspect | Status picked up | `picked_up_at` | `orders.view` | Returns › Picked up |
| Inventory | SKUs out of stock | Published SKUs at 0 units | — | stock or catalog permission | Stock › Out of stock, Published |
| | Low stock SKUs | Published SKUs with 1–2 units | — | stock or catalog permission | Stock › Low, Published |
| | Draft products | Products in draft | — | `catalog.manage` | Products › Draft |

### C. Recent orders and Low stock

- **Recent orders** (`orders.view`): latest 5 by placed time, then number. Order number, time, customer name, total, status badge. No phone or address. "View all orders".
- **Low stock** (stock or catalog permission): up to 5 published SKUs with 1–2 units, lowest first, then name and SKU. Name, SKU, size, purity, weight, units. "View low stock".

### D. Recent activity and Recent stock receipts (new)

- **Recent activity** (`orders.view`): the latest 5 order events from the order history Palace already records (`customer_order_event`): placed, payment confirmed, released, packed, dispatched, delivered, delivery failed, cancelled, return requested, refunded. Each shows time, order number (link), event in plain words and who did it ("Customer" or the staff name). Staff with stock but not order permission see the latest 5 stock movements instead, with reason and who made them.
- **Recent stock receipts** (`stock.receive` or `vendors.manage`): latest 5 receipts with reference, vendor, received date and units. No supplier invoice number or cost.

### What stays off Overview

Charts, comparisons with earlier days, top products, sales by channel or method, customer counts, team and role counts, PIN codes. These belong in Analytics or in their own modules.

## 5. API changes

`GET /staff-api/overview` gains:

1. `oldest` timestamps per To do row, computed in the same query as each count (for example `min(released_at)` for Ready to pack).
2. `activity`: the latest 5 order events, or the latest 5 stock movements for stock-only roles, permission-checked on the server.
3. Today's four numbers stay as they are.

No new tables or migrations. Each section still fails on its own and is listed in `unavailable`.

## 6. Visual design

- Workspace tokens only: white cards, warm grey borders, gold accent on card icons and links, Nunito Sans.
- Stat cards: label (muted, 13 px), number (26 px, bold), note (12 px). Same height in a row.
- Area cards: equal height in a row; rows 44 px tall; count pills grey for stages, red or amber for exceptions above zero, faint for zero.
- Lists: 56 px rows, title and muted second line, ellipsis on overflow.
- Focus rings and keyboard access on every link; status words beside every coloured count.

## 7. Checks before handing back

- API script (`scripts/overview-check.mjs`, extended): count parity for every row, `oldest` ages against the lists, activity bounded and permission-filtered, Today boundaries at midnight IST, failed sections.
- Roles: Admin, Customer support, Store / fulfilment, Accounts, Catalog manager, Inventory & vendors. Each sees only its own cards, and the layout doesn't change when counts go to zero.
- Browser at 1440, 1280, 1024 and 390 px: no sideways scroll, no clipped text, every link opens the right tab, no console errors.
- Production build.

## 8. Decisions for the owner

| # | Question | Recommendation |
|---|---|---|
| O1 | Show the "oldest …" waiting age on To do rows? | Yes. It shows which queue is falling behind. |
| O2 | Add the Recent activity feed? | Yes, from existing order history. Ten events. |
| O3 | Show the Amount confirmed card to every role with `orders.view` (Customer support included)? | Yes. Those roles already see order totals and payments on order pages. Choose No to limit it to Admin and Accounts. |
| O4 | Add a "Store setup" card for Admin when settings are incomplete (bank details for Manual payment, seller details for invoices)? | Not now. It would appear and disappear, which breaks the fixed layout. Settings already shows what's missing. |
