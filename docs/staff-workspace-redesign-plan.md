# Staff workspace redesign plan

Status: **built** (2 December 2026). The owner approved the plan; decisions C1–C7 in section 9 were taken as recommended. Section 10 lists where the build differs from this plan.

The staff workspace (`/staff`) works, but it grew one module at a time: each page has its own layout, editors sit inline above tables, success messages are loose paragraphs, actions are text buttons in different places, and the navigation is a row of links. This plan replaces the whole workspace, from sign-in through every module, with **one shell, one set of components and four page patterns** (list, view, create, edit). Every module then looks and behaves the same on a phone, a tablet and a laptop.

The redesign changes the **web app only**. The API, permissions, business rules and check scripts stay as they are, except for the few additions listed in section 7.

## 1. What we learned from research

Patterns are taken from public design guidance and common practice in e-commerce and back-office tools. No other company's assets, icons, copy or code are used (AGENTS.md).

| Source | What we take |
| --- | --- |
| Apple Human Interface Guidelines, *Sidebars* and *Split views* | A sidebar lists top-level areas; **at most two levels**, with short group titles; familiar symbols as icons; let people **hide** the sidebar but don't hide it by default; **don't put critical actions at the bottom** of a sidebar; prefer a compact control (drawer or tab bar) when space is limited |
| Shopify Polaris, *Index table* composition | A list of one kind of object; the **row's main link opens the detail page**; status as a **badge whose tone matches the state**; row actions kept light; **bulk actions** replace the search bar when rows are selected; **confirm destructive actions in a modal, confirm results with a toast**; numeric columns **right-aligned**; columns **stack into a card on small screens**; pagination with the count shown outside the table |
| Baymard Institute, form usability research | **One column** of fields; **labels above fields** (fewer fixations than left labels, still visible while typing, best on mobile); only group fields on one line when they form one thing (city, state, PIN); no placeholder-as-label |
| Admin dashboard practice (shadcn/ui data tables, AdminLTE, UX Design articles) | Filter chips for active filters; a distinct **empty state** for "nothing yet" versus "no matches"; **icon + small badge** for status, never colour alone; row actions in a consistent last column |
| Medusa and Saleor admins (open-source commerce) | Main sidebar for daily work, a separate **Settings** area for store setup, a top bar for search and the account menu |
| Jewellery ERPs (BUSY, Odoo jewellery apps, Synergics, Jewell Master and others) | Jewellery-specific needs: **weight, purity and HUID** visible on stock and order pages; **stock valuation** and live counts on the dashboard; vendor (karigar/supplier) records with history; GST-ready documents. Palace's scope is retail e-commerce, so no manufacturing or savings-scheme modules are added |

Sources: [Apple, Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars), [Apple, Split views](https://developer.apple.com/design/human-interface-guidelines/split-views), [Shopify, Index table](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table), [Baymard, avoid multi-column forms](https://baymard.com/blog/avoid-multi-column-forms), [Baymard, label placement](https://baymard.com/guidelines/685-placement-of-form-field-labels), [Baymard, mobile label position](https://baymard.com/blog/mobile-form-usability-label-position), [AdminLTE, admin dashboard design](https://adminlte.io/blog/admin-dashboard-design/), [UX Collective, data tables for SaaS](https://uxdesign.cc/designing-efficient-data-tables-for-saas-platforms-9137835475b3), [Medusa admin](https://medusajs.com/admin), [Saleor open source](https://saleor.io/open-source), [BUSY jewellery software](https://busy.in/accounting-software/jewellery-shop.md), [Odoo RG jewellery management](https://apps.odoo.com/apps/modules/19.0/rg_jewelery_management_system).

## 2. Design principles

1. **One way to do each thing.** The same component, icon, position and wording for the same action in every module.
2. **Lists to find, view pages to understand, forms to change.** Tables never hold editors; editing always opens a form page.
3. **The next step is obvious.** Workflow records (orders, returns, refunds, payments) show one highlighted next action, chosen by status and permission.
4. **Calm and professional.** White surfaces, warm greys, one gold accent for primary actions and the current item. No decoration, no colour except for meaning.
5. **Works everywhere.** Phone (360–767 px), tablet (768–1199 px) and laptop or desktop (1200 px and above), by touch, mouse or keyboard.
6. **Nothing staff can't undo is one click.** Deactivate, cancel, reject and refund always confirm in a dialog that says what will happen.

## 3. The shell: sidebar, top bar, profile

```
┌──────────────┬────────────────────────────────────────────────────────────┐
│ KP Palace    │  Orders / KP-ORD-000100           [ Search orders… ⌘K ] (HS)│  top bar
│ Staff        ├────────────────────────────────────────────────────────────┤
│              │                                                            │
│ ◻ Overview   │  Page header: title · count · primary action               │
│              │                                                            │
│ SALES        │  Page content                                              │
│ ◻ Orders   3 │                                                            │
│ ◻ Payments 1 │                                                            │
│ ◻ Returns    │                                                            │
│ ◻ Refunds  ! │                                                            │
│ CATALOG      │                                                            │
│ ◻ Products   │                                                            │
│ ◻ Collections│                                                            │
│ INVENTORY    │                                                            │
│ ◻ Stock      │                                                            │
│ ◻ Receipts   │                                                            │
│ ◻ Vendors    │                                                            │
│ PEOPLE       │                                                            │
│ ◻ Customers  │                                                            │
│ ◻ Team       │                                                            │
│ ◻ Roles      │                                                            │
│ STORE        │                                                            │
│ ◻ Shipping   │                                                            │
│ ◻ Settings   │                                                            │
│      «       │                                                            │
└──────────────┴────────────────────────────────────────────────────────────┘
```

**Sidebar** (248 px; collapses to a 72 px icon rail)

- Palace logo and "Staff" at the top. Selecting it goes to Overview.
- Groups, each with a short title: **Sales**, **Catalog**, **Inventory**, **People**, **Store**. That's two levels at most, per Apple's guidance. Only sections the member's role allows are shown. An empty group is hidden.
- Each item has an icon, a label and an optional **count badge** for work waiting: orders ready to release, payments to verify, returns awaiting action, failed refunds.
- The current item has a gold left bar, a tinted background and `aria-current="page"`.
- A collapse button (`«`) toggles the icon rail, and the choice is remembered. In the rail, labels show as tooltips.
- Nothing critical sits at the bottom of the sidebar. Sign out lives in the profile menu (Apple: "avoid putting critical information or actions at the bottom of a sidebar").

**Top bar** (56 px, sticky)

- **Breadcrumbs** (Orders / KP-ORD-000100) on tablet and up. On phones, a back arrow plus the page title.
- **Quick find** (`⌘K` / `Ctrl K`): type a reference to jump to it. KP-ORD, KP-PAY, KP-RET, KP-REF, KP-GRN, KP-CUS, KP-VEN, a SKU or a name open the matching record or a filtered list. No new API is needed, because prefixes route to existing pages.
- **Profile menu** on the right: an avatar with initials. It opens:
  - name, role and staff reference (KP-STF-…), email
  - **Change password**
  - **Sign out**, last, separated by a divider, in neutral (not red) text

**Responsive behaviour**

| Width | Sidebar | Top bar | Tables |
| --- | --- | --- | --- |
| ≥ 1200 px | Expanded (can collapse) | Breadcrumbs, quick find, profile | Full table |
| 768–1199 px | Icon rail by default; expands over content | Same | Full table; low-priority columns hidden |
| < 768 px | Hidden; **☰** opens it as a drawer (swipe or Esc to close, focus trapped) | Menu, title, search icon, avatar | Each row becomes a card |

## 4. Shared components (one set, used everywhere)

All live in `apps/web/components/workspace/`, with styles in a rewritten `styles/workspace.css` (`ws-` prefix) built on design tokens (section 6).

| Component | Purpose |
| --- | --- |
| `WorkspaceShell`, `Sidebar`, `TopBar`, `ProfileMenu`, `QuickFind` | The frame above |
| `PageHeader` | Title, optional count or subtitle, status badge, **primary action** on the right, secondary actions in a `⋯` menu, breadcrumbs |
| `DataTable` | Sortable columns, sticky header, right-aligned numbers, optional row selection with a bulk bar, a row-actions column, pagination ("1–25 of 132"), loading skeleton, and card layout on phones |
| `FilterBar` | Status **tabs with counts** (All · Active · Inactive), search box, filter menus, active **filter chips** with "Clear all" |
| `StatusBadge` | One component for every status. Tone (`success`, `warning`, `critical`, `info`, `neutral`, `accent`) plus a dot icon and text, never colour alone. One mapping file covers all statuses in Palace |
| `RowActions` | The uniform action icons (below) |
| `EmptyState` | Two variants: "No vendors yet" with the create button, and "No matches" with Clear filters |
| `DetailLayout`, `Card`, `DescriptionList`, `ActivityTimeline` | View pages |
| `FormPage`, `FormSection`, `Field`, `FormActions` | Create and edit pages |
| `ConfirmDialog` | For deactivate, cancel, reject, refund and delete; states the consequence; destructive actions in red |
| `Toast` | "Vendor saved", "Order dispatched", with Undo only where the API supports it. Replaces `?saved=1` paragraphs |
| `Tabs`, `Tooltip`, `Menu`, `Switch`, `Skeleton`, `Pagination` | Building blocks |
| `Icon` | One icon set at one size (20 px in UI, 16 px in tables), 1.5 px stroke |

**Row actions: the same three icons in the same order on every list**

| Icon | Action | When shown |
| --- | --- | --- |
| 👁 eye | **View** (`/staff/<module>/<id>`) | Always. Clicking the row's main link does the same |
| ✎ pencil | **Edit** (`/staff/<module>/<id>/edit`) | Editable records, with permission |
| ◐ switch | **Active / Inactive** toggle | Records with an active state, with permission. Turning off asks for confirmation, turning on doesn't |

- Icon buttons are 32 px (44 px touch targets on phones), each with a tooltip and an `aria-label` such as "Edit vendor Shree Gold".
- On phones, the three collapse into one `⋯` menu on each card.
- Workflow records (orders, payments, returns, refunds) have **View** only. Their actions live on the view page as the highlighted next step.
- Inactive rows show at 60% opacity with an "Inactive" badge, and the **Active** tab hides them.

## 5. Page patterns

### 5.1 List page

```
Vendors                                                   [ + Add vendor ]
[ All 12 ] [ Active 10 ] [ Inactive 2 ]
[🔍 Search name, reference, GSTIN… ]  [ State ▾ ]        Filters: Tamil Nadu ✕  Clear all
┌───┬──────────────┬──────────┬───────────┬──────────┬─────────┬──────────┐
│ ☐ │ Vendor ↑     │ Reference│ GSTIN     │ Receipts │ Status  │          │
├───┼──────────────┼──────────┼───────────┼──────────┼─────────┼──────────┤
│ ☐ │ Shree Gold   │ KP-VEN-1 │ 33AB…1Z5  │       14 │ ● Active│ 👁 ✎ ◐  │
└───┴──────────────┴──────────┴───────────┴──────────┴─────────┴──────────┘
1–25 of 132                                              ‹ Prev   Next ›
```

- The first column is the record's name or reference, and it links to the view page.
- Sorting, filters, tab and page live in the URL, so lists can be shared and bookmarked, and Back works.
- Twenty-five rows per page. The current API returns up to 200 rows, so paging happens on the page for now (section 7).

### 5.2 View page

```
‹ Vendors
Shree Gold  ● Active                                  [ ✎ Edit ] [ ⋯ ]
KP-VEN-000001 · added 2 Dec 2026 by staff@palace.test
┌─ Details ──────────────────────────────┐  ┌─ Status ─────────────────┐
│ Legal name     Shree Gold Pvt Ltd      │  │ Active since 2 Dec 2026  │
│ GSTIN          33ABCDE1234F1Z5         │  │ [ Deactivate ]           │
│ Contact        …                       │  ├─ Activity ───────────────┤
├─ Stock receipts (14) ──────────────────┤  │ ● Details changed · 3 Dec│
│ table…                                 │  │ ● Added · 2 Dec          │
└────────────────────────────────────────┘  └──────────────────────────┘
```

- Two columns on a laptop (main 2/3, side 1/3). On tablet and phone, one column with the side panel first.
- Facts are shown as label/value description lists, never as disabled inputs.
- Related records (receipts, payments, refunds) appear as compact tables inside cards.
- Workflow records put the **next step card at the top**, for example *Pack checklist*, *Dispatch*, *Approve or reject*. It's highlighted, so staff never hunt for it.

### 5.3 Create and edit pages

```
‹ Vendors
Add vendor                                            
┌─ Business ─────────────────────────────┐
│ Legal name *                           │
│ [                                    ] │
│ Trade name                             │
│ [                                    ] │
│ GSTIN                                  │
│ [                                    ] │
│ 15 characters, for example 33ABCDE…    │
├─ Address ──────────────────────────────┤
│ Address line *                         │
│ [                                    ] │
│ City *            State *     PIN *    │  ← one entity, one row (Baymard)
│ [          ]      [     ▾]    [      ] │
└────────────────────────────────────────┘
                                  [ Cancel ]  [ Save vendor ]   ← sticky footer
```

- **One column, at most 680 px wide**, with labels above fields and help text below. Required fields are marked with `*`, and the legend says so once.
- Sections are cards, each with a title and an optional one-line explanation.
- Errors are checked when a field loses focus and again on save. A summary at the top links to each error, and the first invalid field gets focus.
- A **sticky action bar** holds Cancel and the primary action, which names what it does ("Save vendor", "Publish product"). The bar sits at the bottom on phones too.
- Leaving with unsaved changes asks first.
- Create and edit use the **same form component**. Edit pre-fills it and adds a "Reason for change" field where the API needs one (settings, stock).

### 5.4 Sign-in and password

- **Staff sign-in:** a centred card on a light background, with the Palace logo, "Staff sign-in", email, password with a show/hide eye, and a **Sign in** button. Errors appear above the fields. A "Forgot password? Ask an Admin to reset it" note matches today's rule. No storefront header or footer.
- **First sign-in / change password:** the same card style, with new password and confirm fields, live rules (14+ characters) and a strength hint.

### 5.5 Overview (dashboard)

- **Work queues** as cards with counts, each linking to the filtered list: Ready to release, Ready to pack, Ready to dispatch, Delivery problems, Payments to verify, Returns awaiting action, Refunds failed, Products out of stock. A member only sees queues their role allows.
- **Today:** orders placed, value paid and delivered today, as plain numbers.
- **Recent orders** (5 rows) and **Low stock** (5 SKUs, with weight and purity where known).
- No charts in this phase.

## 6. Visual system (design tokens)

| Token | Value |
| --- | --- |
| Font | Nunito Sans (already loaded, OFL) for everything; tabular numbers for amounts and counts. Cormorant Garamond only for the logo lock-up, not workspace headings |
| Type scale | 12 · 13 (table) · 14 (body) · 16 · 20 (section) · 24 (page title) · 30 (dashboard numbers) |
| Colours | Surface `#ffffff`; canvas `#f7f6f3`; borders `#e7e3dc`; text `#1f1c18` / muted `#6b6259`; **accent gold** (the storefront's gold) for primary buttons, focus and the current nav item |
| Status tones | success green, warning amber, critical red, info blue, neutral grey, each with a tinted background and a dark text pair that meets WCAG AA contrast |
| Spacing | 4 px scale (4, 8, 12, 16, 24, 32, 48) |
| Radius | 8 px for controls, 12 px for cards and dialogs |
| Elevation | Borders, not shadows; one soft shadow for menus, dialogs and the mobile drawer |
| Focus | 2 px gold outline with 2 px offset on every interactive element |
| Motion | 150 ms ease for menus and the drawer; none when `prefers-reduced-motion` is set |

**Status vocabulary.** Every status uses one wording and one tone everywhere, for example:

| Tone | Statuses |
| --- | --- |
| success | Active, Published, Paid, Delivered, Refunded |
| warning | Draft, Pending, Under review, Ready to pack |
| info | Packed, Dispatched, In transit, Approved |
| critical | Failed, Rejected, Delivery failed, Overdue, Delayed |
| neutral | Inactive, Archived, Cancelled, Expired |

## 7. Module mapping

**L** = list · **V** = view · **C** = create · **E** = edit · **◐** = active toggle

| Group | Module | Pages | Row actions | Notes |
| --- | --- | --- | --- | --- |
| — | Overview | dashboard | — | Section 5.5 |
| Sales | Orders | L, V (+ invoice view) | View | Tabs: Ready to release, Pack, Dispatch, In transit, Problems, Delivered, Awaiting payment, Cancelled, All. The view page has a next-step card (release, pack, dispatch, delivery, cancel) |
| Sales | Payments (Manual review) | L, V | View | Approve and reject on the view page |
| Sales | Returns | L, V | View | Approve, reject, picked up and inspect on the view page |
| Sales | Refunds | L, V | View | Retry and record transfer on the view page; Refund needed tab |
| Catalog | Products | L, V, C, E | View, Edit, **Publish/Archive** menu | Products have three states (draft, published, archived), so the toggle becomes a small status menu. Variants, prices, images and weight/purity sit on the view page |
| Catalog | Collections | L, V, C, E | View, Edit | No active flag today (decision C3) |
| Inventory | Stock | L, V (SKU history) | View, **Adjust** | Adjust opens a form page with a reason |
| Inventory | Stock receipts | L, V, C | View | Receipts are records and are never edited |
| Inventory | Vendors | L, V, C, E | View, Edit, ◐ | Already has active/inactive |
| People | Customers | L, V | View | Read-only today (decision C4) |
| People | Team | L, V, C, E (role) | View, Edit, ◐ | Reset password on the view page |
| People | Roles | L, V, C, E | View, Edit | Custom roles can be deleted (confirm); seeded roles can be reset |
| Store | Shipping (delivery PIN codes) | L, V, C, E | View, Edit, ◐ | Already has active/inactive |
| Store | Settings | V, E | — | Sections: Manual payment, Seller details; change history on the view page |

**Routes.** Lists stay where they are (`/staff/vendors`). New pages are `/staff/vendors/new`, `/staff/vendors/[ref]` and `/staff/vendors/[ref]/edit`, and the same for every module. Old query-string URLs (`?vendor=…`, `?new=1`) redirect to the new routes.

**API additions** (small, no rule changes):

- Count endpoints for the sidebar badges and tabs, where not already present (vendors by status, products by status, PIN codes by status).
- Single-record GETs where the API only returns lists today (a vendor's detail exists; a delivery PIN and a staff member need one).
- Server-side paging (`page`, `size`, `sort`) on the six largest lists: orders, products, stock, customers, refunds and payments. Optional in the first pass, since lists are small today.

## 8. Build steps and checks

| Step | Builds | Check |
| --- | --- | --- |
| 1 | Tokens, `workspace.css`, icon set, shell (sidebar with groups and badges, top bar, profile menu, mobile drawer), sign-in and password pages | Navigation and sign-out work by mouse, keyboard and touch at 390, 768, 1024 and 1440 px |
| 2 | Shared components: PageHeader, DataTable (cards on phone), FilterBar, StatusBadge, RowActions, EmptyState, DetailLayout, Form kit, ConfirmDialog, Toast; a hidden `/staff/ui` reference page showing every component | Every component documented on one page; keyboard and screen-reader labels checked |
| 3 | Inventory: Vendors, Stock receipts, Stock (the first full module, setting the template) | List, view, create, edit and toggle match sections 5.1–5.3 |
| 4 | Catalog: Products (view and edit split out of today's editor), Collections | Product create and edit keep every current rule (prices, variants, publish checks) |
| 5 | Sales: Orders, Payments, Returns, Refunds with next-step cards | The Phase 4 browser walk-through still passes on the new screens |
| 6 | People and Store: Customers, Team, Roles, Shipping, Settings; Overview dashboard | Role-limited staff see only their sections, queues and actions |
| 7 | Polish and QA: empty, loading and error states everywhere; old URL redirects; docs (README, conventions) | Screenshots of every page at 4 widths; axe accessibility scan with no serious issues; all API check scripts and the production build pass |

Each step ships working pages: an old page is replaced only when its new version is complete. The API check scripts don't change, because the API doesn't. Browser checks are updated for the new screens.

**Done means:**

- every list has the same header, tabs, search, table, row actions, empty state and pagination
- every record has a view page
- every form is one column with a sticky Save
- every destructive action confirms
- every page works on a 360 px phone, a tablet and a laptop with no sideways scrolling, except inside wide tables, which scroll within their card on tablet

## 9. Decisions for the owner

| # | Question | Recommendation |
| --- | --- | --- |
| C1 | Icon set | **Lucide** (open-source, ISC licence, about 1,500 consistent line icons, used as React components). It covers every action and module with one style. The alternative is extending Palace's own small icon file by hand |
| C2 | UI library | **No framework**: own components in plain CSS with the tokens above, as today. It's lighter, matches the storefront, and adds no new dependencies besides the icon set. The alternative is adopting an open-source kit such as shadcn/ui with Tailwind, which is faster to start but changes the whole styling approach |
| C3 | Collections: add Active/Inactive? | **Yes**: one migration (`active` on `collection`); inactive collections are hidden from the storefront |
| C4 | Customers: allow staff to deactivate a customer account? | **Not now.** View only until there's an agreed policy for blocking customers |
| C5 | Bulk actions (select rows, then act) | Only where they save real time: **Products** (publish, archive) and **Shipping** (activate, deactivate PIN codes). Everywhere else, rows have no checkboxes |
| C6 | Dark mode | **No** for now; the tokens make it possible later |
| C7 | Sidebar order | Sales → Catalog → Inventory → People → Store, as drawn in section 3 |

## 10. As built

Every module follows the list, view, create and edit patterns in section 5, on the shell in section 3. Differences from the plan:

- Row actions stay as icon buttons on phone cards (view, edit, Active switch) instead of a ⋯ menu. Three icons fit at 390 px and save a tap.
- Lists fetch the module's full list from the API and filter, sort and page it on the server page, 25 rows at a time. Tab counts are computed from that list. Server-side paging in the API can come later if lists grow past a few thousand rows.
- Customers are view-only (C4). The staff customer list now returns the KP-CUS number, name and order count, so a customer page can link to their orders. The list still shows the latest 200 customers.
- Team, Roles, Shipping and Settings each have view and edit pages. Settings is read-only until you choose Edit settings.
- The Active switch and the product status menu show their toast from the action result, so the message still appears when the row leaves a filtered tab or moves to another page.
- No component reference page at `/staff/ui` yet; the components in `components/workspace/` are documented in their own comments.

Old staff URLs redirect: `?edit=`, `?vendor=`, `?sku=`, `?payment=`, `?pin=`, `?new=1`, `?state=` and `?stage=` go to the matching view page or tab.

### Staff Overview

The Overview was redesigned again after owner feedback; [the Overview plan](staff-overview-plan.md) describes the current page (Today, To do by area, recent orders and low stock, recent activity and stock receipts). The paragraphs below describe the earlier version and its checks.

Overview at `/staff` is an operational page. It shows role-aware shortcuts, actionable exceptions, the three order stages, today's placement, payment confirmation and delivery numbers, the five latest orders, and low-stock SKUs or recent stock receipts. Analytics owns charts and comparisons. Each activity number uses its own event timestamp and the Asia/Kolkata day boundary. Payment confirmations exclude late payments flagged for refund.

`GET /staff-api/overview` reuses the queue definitions and checks permissions before reading each section. A section failure has an unavailable state. The published out-of-stock SKU count opens Stock with both the stock level and product status applied. The secondary panel can show a receipts failure when it would otherwise fall back to the receipts view.

Verification covered the admin page, order-only and catalog-only roles, all queue destinations and their API count parity, the Orders list after the query refactor, and bounded recent records. PostgreSQL fixtures covered zero data, a payment after midnight IST against an order placed before midnight, delivery timing, late payments, and multiple variants. The production render was exercised with empty and failed sections and an expired staff session. The production build passed.

Nine local API scripts passed, covering stock, staff roles, orders, gateway, manual payments, release, fulfillment, wallet linking, and after-sales. The Phase 2 script expects synthetic linking fixture mode and reported six linking-related failures against the running HTTP integration. The HTTP wallet integration check passed separately. The authenticated admin Overview was inspected in Chrome through its accessibility tree. A fresh phone screenshot and the full browser walkthrough are still pending.

`node scripts/overview-check.mjs .env` checks the Overview API. It covers each count against the list it opens, bounded and real recent records without contact or supplier details, and the sections returned to Customer support, Catalog manager, Inventory & vendors and Accounts. It also checks two sizes at zero counting as two SKUs, an order placed at 23:50 IST and paid at 00:10, a payment at 23:59 the day before, and a paid order whose status changed later. A failing returns section must be reported while the rest loads. The script briefly changes timestamps, stock and one table name in the local database and restores them. It passed, along with the stock, staff roles, fulfilment and manual payment scripts. A browser walkthrough at 1440, 1280, 1024 and 390 px wide covered the admin page and three limited roles, every queue link, and a failed section, with no console errors. Order, release and after-sales scripts need the `palace-sample-gold-ring` product, which the current demo seed does not have.
