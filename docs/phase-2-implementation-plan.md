# Phase 2 implementation plan · Accounts, bag, shipping and checkout review

**Status:** Approved by the owner on 2 December 2026 with every recommendation in section 9 (D1–D14), and implemented for local review. See [What shipped](#what-shipped) and the [local review steps](../README.md#phase-2-review-accounts-bag-shipping-and-checkout-review).
**Scope:** Phase 2 ends at a server-priced checkout review. Order placement, stock reservations, gateway payments and wallet debits belong to Phase 3. The existing KuberanGold jewellery shop stays operational until the approved cutover.

Related: [End-to-end plan](implementation-plan.md) · [Phase 1 plan](phase-1-implementation-plan.md) · [Account and checkout wireframes](phase-1-account-checkout-wireframes.md) · [Conventions](conventions.md)

---

## 1. Current implementation status

### Web routes (`apps/web/app`)

| Route | What it does today |
| --- | --- |
| `/` | Homepage: hero, categories, new arrivals, editorial banners, budgets, FAQ. Synthetic merchandising from `content/home-merchandising.ts` |
| `/shop`, `/shop?category=…&q=…` | Catalog listing with search, filters, sort and paging, backed by the Palace catalog API |
| `/shop/[slug]` | Product detail with variant (SKU) picker, price and availability. **Add to bag** and the wishlist heart open placeholder panels only |
| `/collections/[slug]` | Collection listing |
| `/account/sign-in`, `/account/sign-up` | Centered card with mobile OTP. Shares `OtpSignInForm`. Copyable development OTP toast |
| `/account` | Basic My Palace: shows the verified mobile and **Sign out** |
| `/credits` | Photo credits |
| `/staff/sign-in`, `/staff`, `/staff/products`, `/staff/products/[slug]`, `/staff/collections` | Staff workspace: catalog dashboard, product and SKU editing, publish and archive, collections |

Header actions (`components/layout/shopping-actions.tsx`): **Stores** links to `/#stores`. **Wishlist** and **Bag** open static popover panels with a hard-coded `0` count. **Account** links to `/account`. The mobile tab bar has Home, Discover, Categories, Find Store and My Account.

### API (`apps/api`, package `com.kuberangold.palace`)

| Package | Endpoints | Notes |
| --- | --- | --- |
| `catalog` | `GET /catalog/...` (public), `/catalog/staff/...` (staff) | Products, variants (SKUs), collections, activity log |
| `customer` | `POST /customer-api/session/otp/request`, `POST /customer-api/session/otp/verify`, `GET /customer-api/session`, `DELETE /customer-api/session` | OTP with cooldown and attempt limit. Seven-day bearer sessions stored as hashes. Profile returns only `mobile` |
| `staff` | `/staff-api/session` | Email and password staff sessions. **Staff have no roles yet** |

### Database (`palace` schema, Flyway)

| Migration | Tables |
| --- | --- |
| `V1__palace_foundation.sql` | Schema comment |
| `V2__catalog.sql` | `staff`, `staff_session`, `category`, `product` (with `revision`), `variant` (`sku`, `stock`, `price numeric(14,2)`), `collection`, `collection_product`, `catalog_activity` |
| `V3__customer_sign_in.sql` | `customer (id, mobile unique)`, `customer_otp`, `customer_session` |

Configuration: `DEVELOPMENT_OTP_PREVIEW_ENABLED` and `PALACE_CUSTOMER_CONSOLE_OTP_ENABLED` both default to false, and the production profile blocks development delivery.

### Sibling KuberanGold facts relevant to Phase 2 (read-only inspection)

- `kuberangold.customers` has `customer_id uuid`, `mobile_number varchar(16) unique`, `status ACTIVE | INACTIVE`, and a separate KYC status.
- KuberanGold already runs its own jewellery shop shipping table, `shop_shipping_rates`. It is keyed by six-digit PIN, has a `*` default row, a fee, an active flag, and a trigger-written `shop_shipping_rate_events` history. Palace will keep its **own** table. The KuberanGold design is a useful precedent for the audit trigger and the `*` fallback.
- No server-to-server customer lookup endpoint for Palace exists yet. It must be added in the KuberanGold repository, which is outside this repository and needs separate approval.

---

## 2. Reference review

### Method and evidence

I fetched official public pages only. Several sites render their header and checkout with JavaScript, or block automated fetches (Tanishq pages returned 403, Malabar 503, Lalithaa showed a loading shell). Where a label could not be verified from an official page, the cell says **not verified**. Nothing here comes from a signed-in session. Staff workflows are never visible publicly, so every staff screen below is a **Palace proposal**.

### Competitor comparison

| Journey | Jos Alukkas (primary) | Tanishq | Joyalukkas | Malabar | Kalyan / Candere | GRT | Lalithaa |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Account access** | User icon opens a panel headed **Sign In or Create an Account** with **Create an Account** and **Sign In** buttons ([home](https://www.josalukkasonline.com/), [FAQ](https://www.josalukkasonline.com/faq)) | **My Account**. Guest checkout allowed. The cart shows **Login to Checkout** ([My Account](https://www.tanishq.co.in/my-account.html), [Help & FAQs](https://www.tanishq.co.in/help-faqs.html)) | Not verified (homepage shell only) | **My Account** for order status ([shipping policy](https://malabar191.malabargoldanddiamonds.com/shipping-policy.html), via search snippet) | **My Account** at the top of every page ([Candere FAQ](https://www.candere.com/faq)) | **LOG IN** in the header → `/customer/account/login/` ([home](https://www.grtjewels.com/)) | Not verified |
| **Wishlist** | Header heart **Wishlist** → `/wishlist` | Wishlist named as an account benefit ([My Account](https://www.tanishq.co.in/my-account.html)) | Not verified | Not verified | Not verified | Header **Wishlist** with a count → `/wishlist/` | Not verified |
| **Bag / cart** | Header icon **Cart** with a count → `/my-cart`. The FAQ says **Shopping Bag**, then **Secure Checkout** or **Continue Shopping** | **Cart** → `/cart` | Not verified | Not verified | **shopping bag** in the FAQ | **My Cart** → `/checkout/cart/` | Not verified |
| **Saved addresses** | Not publicly visible | Not verified | Not verified | Shipping details editable in **My Account** | Not verified | Not verified | Not verified |
| **PIN delivery check** | **Do you ship to my location(Pincode) ?** with a **Check Now** button ([FAQ](https://www.josalukkasonline.com/faq)). The homepage **Find Store** PIN field is a store finder, not a delivery check | PIN entered on the product, cart or checkout page; cart PIN cannot be edited after reservation ([Help & FAQs](https://www.tanishq.co.in/help-faqs.html)) | Confirm the PIN; a pop-up shows if not serviceable ([delivery article](https://joyalukkasebs.zohodesk.in/portal/en/kb/articles/delivery)) | Delivery to home, work or a showroom, not public places | **Use your Pincode** for express delivery, COD and stores ([FAQ](https://www.candere.com/faq)) | Not verified. **Delivery Information** in the footer → `/delivery-information/` | Not verified |
| **Delivery fee** | Free shipping in India ([FAQ](https://www.josalukkasonline.com/faq)) | Not verified (page blocked) | Free delivery across India | Not verified | Free and insured in transit ([FAQ](https://www.candere.com/faq)) | **Free Shipping & Delivery** advantage | Not verified |
| **Checkout review** | **Secure Checkout Screen** → **Billing and Shipping** → **Payment Options** → place order ([FAQ](https://www.josalukkasonline.com/faq)) | **Login to Checkout** from the cart | Not verified | Not verified | Proceed to checkout, then shipping and payment ([FAQ](https://www.candere.com/faq)) | Cart at `/checkout/cart/` | Not verified |
| **Order tracking** | **Order History** in the account ([FAQ](https://www.josalukkasonline.com/faq)) | **Track Order** by email and order number for guests; order history for signed-in users ([Help & FAQs](https://www.tanishq.co.in/help-faqs.html), [track](https://www.tanishq.co.in/order/track)) | Sign in, then **Track Order** ([delivery article](https://joyalukkasebs.zohodesk.in/portal/en/kb/articles/delivery)) | **My Account** | **My Order History** under **My Account**, plus **Order Tracking** | Not verified | Not verified |
| **Payment labels** | **Secure Payment** trust badge; **Payment Options** step | COD by PIN and cart value | **Save this Card** | Not verified | Cards, UPI, net banking; partial COD by PIN | Visa, Mastercard and UPI marks | Not verified |

Phase 2 is informed by these patterns:

1. Every site keeps **Wishlist** and the bag or cart as header icons with a count. Palace already has this shape. It needs real counts.
2. The PIN check appears **early**, on the product page, and again in the cart and checkout (Jos, Tanishq, Candere). Palace should use one serviceability service in all three places.
3. Checkout is gated by sign-in (Tanishq **Login to Checkout**, Jos **Secure Checkout**). Palace already requires OTP accounts, so guests can fill a bag but sign in at checkout.
4. Order tracking lives under the account (**Order History**). Palace adds an empty **Orders** entry now and fills it in Phase 3 and 4.

### Proposed Palace naming

Use one term per concept everywhere: header, product page, My Palace, checkout and staff.

| Concept | Palace label (visible) | Where | Route | Purpose | Reference basis |
| --- | --- | --- | --- | --- | --- |
| Account area | **My Palace** (header short label **Account**) | Header, tab bar **My Account** → rename to **My Palace** | `/account` | Account home | Jos **Sign In or Create an Account**; Palace already uses My Palace |
| Sign in | **Sign in** | Tab on the auth card, header panel | `/account/sign-in` | OTP sign-in | Jos **Sign In** |
| Sign up | **Create account** | Tab on the auth card | `/account/sign-up` | OTP signup (Palace account only) | Jos **Create an Account** |
| Linked account | **KuberanGold account** · status **Linked** | My Palace card | `/account` | Shows link outcome | Palace proposal |
| Wallet (Phase 3) | **KuberanGold Wallet** | My Palace, checkout payment | — | Shown only when capability is on and the link is eligible | Existing wireframes |
| Saved addresses | **Saved addresses** | My Palace, checkout | `/account/addresses` | Manage delivery addresses | Palace proposal (Malabar edits shipping in My Account) |
| Wishlist | **Wishlist** | Header heart, product card heart, product page, My Palace | `/wishlist` | Saved designs | Jos **Wishlist** → `/wishlist` |
| Bag | **Bag** (header) · **Shopping bag** (page title) | Header, product **Add to bag**, tab bar | `/bag` | SKUs and quantities | Jos FAQ **Shopping Bag**; Palace already says Bag |
| Bag primary action | **Secure checkout** | Bag page and drawer | → `/checkout` | Start the review | Jos **Secure Checkout** |
| Bag secondary action | **Continue shopping** | Bag, empty states | → `/shop` | | Jos **Continue Shopping** |
| PIN check | **Check delivery** with field **Delivery PIN code** and button **Check** | Product page, bag, checkout | — | One serviceability answer | Jos **Check Now** / **Pincode** |
| Checkout review | **Checkout** · step heading **Review your order** | Checkout page | `/checkout` | Server quote | Jos **Secure Checkout Screen** |
| Totals | **Item total**, **Delivery fee**, **Amount payable** | Bag summary, checkout | — | INR summary | Palace proposal |
| Orders (placeholder) | **Orders** | My Palace | `/account/orders` (Phase 3) | Order history and tracking | Jos **Order History** |
| Staff shipping | **Delivery PIN codes** | Staff nav **Shipping** | `/staff/shipping` | PIN coverage, fee, active, history | Palace proposal |
| Staff customer lookup (optional) | **Customers** | Staff nav | `/staff/customers` | Link status support view | Palace proposal |

Terms to **avoid**: "Cart" (Palace says Bag), "Pincode" in one place and "PIN" in another (use **PIN code**), "Login" (use **Sign in**), "Shipping charges" vs "Delivery fee" (use **Delivery fee** for customers and **Delivery fee** in staff too).

---

## 3. Ownership boundary

| Data | Owner | Palace stores | Rule |
| --- | --- | --- | --- |
| Palace customer, verified mobile, sessions | Palace | Everything | Only Palace OTP creates or signs in a Palace customer |
| KuberanGold customer identity | KuberanGold | `kuberangold_customer_id`, link status, timestamps, the last error code | Palace never stores KuberanGold name, KYC, balance or holdings |
| Wallet capability and eligibility | KuberanGold | A boolean eligibility snapshot with its check time (display only) | Phase 3 rechecks at debit. Phase 2 never shows a balance |
| Addresses, wishlist, bag, shipping rules, quotes | Palace | Everything | Scoped by `customer_id` from the session, never from the request body |
| Existing KuberanGold jewellery shop, its orders and shipping rates | KuberanGold | Nothing | Untouched in Phase 2 |

---

## 4. Screen-by-screen flows

Each screen lists mobile, empty, loading and failure behaviour. Account pages keep the compact centered card on a light background and never use product photos.

### 4.1 Sign in and Create account (existing, extended)

1. **Mobile number** step: unchanged. Error states stay as they are (invalid number, cooldown countdown, rate limit).
2. **OTP** step: unchanged, including the copyable development toast controlled by `DEVELOPMENT_OTP_PREVIEW_ENABLED`.
3. **After verify:** the server creates the session and **then** attempts linking (4.2) with a short timeout (proposal: 2 seconds). Sign-in never waits on, or fails because of, KuberanGold.
4. **Redirect:** go to the `next` parameter if it is a safe relative path (for example `/checkout` from **Secure checkout**), otherwise to `/account`.
5. **Create account** with a number that already has a Palace account signs that account in. A message reads "You already have a Palace account. You're signed in." Proposal: this already happens because verification is shared.
6. **Account switching:** signing in while another Palace session exists deletes the old session first, clears the account-scoped cookies and merges only the guest bag (4.6).

Mobile: unchanged single column. Loading: the button shows **Verifying…** and is disabled. Failure: inline error inside the card, with the code field kept.

### 4.2 Verified-mobile linking

The server-side state machine on `customer_link`:

| State | Set when | Customer sees in My Palace | Retry |
| --- | --- | --- | --- |
| `not_checked` | Customer created, before the first attempt | Nothing | On the next sign-in or My Palace load |
| `linked` | KuberanGold returns a match for an **active** customer and that ID is not linked to another Palace customer | Card: **KuberanGold account · Linked**. Copy: "We found your KuberanGold account for this mobile number." No wallet wording until the capability is on | Eligibility refreshed at most every 24 h |
| `no_match` | KuberanGold confirms no customer with that number | Nothing. Palace-only customers see no KuberanGold content | Recheck on sign-in at most once per 7 days (proposal) |
| `ineligible` | Match found, but inactive or otherwise ineligible | Nothing (proposal). Staff can see it | Recheck on sign-in at most once per 24 h |
| `conflict` | The returned KuberanGold ID is already linked to a different Palace customer | Nothing for the customer. Staff queue entry | Manual staff resolution only |
| `retry_pending` | Timeout, 5xx, network error or auth error | Nothing, or a muted "We couldn't check for a KuberanGold account. We'll try again." (decision D3) | Exponential backoff: 1 min, 5 min, 30 min, then on each sign-in |

Rules:

- Lookup goes **server to server** with a service credential. The mobile number travels in a POST body, never in a URL or log line. Log only a hash of the mobile number.
- A `linked` row is never silently changed to a different KuberanGold ID. A different ID for the same mobile moves the row to `conflict` (number reassignment, decision D4).
- A Palace customer has at most one link, and a KuberanGold ID is linked to at most one Palace customer (unique constraint).
- A failed lookup leaves the Palace account fully usable.

**Local synthetic fixture** (`PALACE_KUBERANGOLD_LOOKUP_MODE=fixture`, default `disabled`, blocked in production). The fixture decides by the last digit of the number:

| Mobile ends in | Fixture answer |
| --- | --- |
| `1` | Match, active, wallet-eligible, with a fixed synthetic UUID per number |
| `2` | Match, inactive |
| `3` | Timeout (retryable) |
| `4` | Match with a UUID already linked elsewhere (conflict) |
| anything else | No match |

Production mode `http` calls the approved KuberanGold endpoint (section 6.3).

### 4.3 My Palace (`/account`)

Layout follows the existing wireframe: a stack of cards on mobile and two columns at 960px and wider.

1. **Header:** "My Palace", the masked mobile number (`+91 98••• ••210`) and **Sign out**.
2. **Next action card**, showing the first that applies: bag has items → "You have 2 items in your bag" with **Secure checkout**; no saved address → **Add a delivery address**; otherwise **Continue shopping**.
3. **KuberanGold account card:** only in the `linked` state (4.2). The wallet line is added in Phase 3 when `PALACE_WALLET_PAYMENTS_ENABLED=true` **and** the snapshot is eligible.
4. **Links:** **Orders** (empty state "Your orders will appear here", Phase 3), **Wishlist (n)**, **Saved addresses (n)**.

Empty: a new customer sees only the header, next action and links. Loading: server-rendered with no spinner; streamed cards use a skeleton block. Failure: if the API is down, show the account header and "Some account details are unavailable right now. Try again." Never show another customer's cached data (all account fetches are `no-store`).

### 4.4 Saved addresses (`/account/addresses`)

1. A list of cards: name, phone, address lines, city, state, **PIN code**, a **Default** badge, and **Edit** and **Remove** actions.
2. **Add address** form fields (decision D5): full name, mobile, house/flat, street/area, landmark (optional), city, state (select), PIN code (6 digits, first digit 1–9), and a **Make this my default** checkbox.
3. On PIN blur, the form shows the serviceability answer inline: "Delivery available · fee ₹150" or "We don't deliver to this PIN code yet." Saving is still allowed. Checkout blocks it.
4. Limit: 10 addresses per customer. Removing is a soft delete so that Phase 3 order snapshots stay intact. Removing the default promotes the most recently used address.

Mobile: full-width form, sticky **Save address** button above the tab bar. Empty: "No saved addresses yet" with **Add address**. Failure: field-level validation messages, and a form-level error for server failures, keeping the typed values.

### 4.5 Wishlist (`/wishlist`)

1. The heart on product cards and product detail toggles. When signed out, tapping it opens the sign-in panel with `next` returning to the product. Proposal: no guest wishlist, matching Tanishq's "save products to a wishlist" as an account benefit.
2. The page is a product grid like `/shop`. Each card has **Remove**, and **Add to bag** when the product has a single SKU, or **Choose size** when it has several.
3. Wishlist items are **products**, not SKUs. Archived products show as "No longer available" with **Remove**.
4. The header count is the signed-in customer's count, or hidden when signed out.

Empty: "Your wishlist is empty. Tap the heart on any design to save it." plus **Continue shopping**. Failure: the toggle reverts and a toast says "Couldn't update your wishlist."

### 4.6 Shopping bag (`/bag` plus the header drawer)

**Add to bag** on the product page adds the **selected SKU**, quantity 1. It then opens the bag drawer ("Added to your bag") with **Secure checkout** and **Continue shopping**.

**Bag page:**

1. Lines: photo, name, size/variant, unit price, a quantity stepper (1 up to the lesser of stock and 5, decision D7), **Remove**, and **Move to wishlist** (signed in).
2. **Check delivery** with the **Delivery PIN code** field (4.7). It defaults to the default address PIN when signed in.
3. Summary: **Item total**, **Delivery fee** ("Enter PIN code" until known), **Amount payable**, and **Secure checkout**.
4. Every view rechecks lines against the current catalog:

   | Condition | Bag shows | Effect |
   | --- | --- | --- |
   | Price changed since added | "Price updated from ₹24,000 to ₹24,500" | Line uses the new price; the notice persists until checkout review |
   | Stock lower than quantity | "Only 1 left. Quantity updated." | Quantity is clamped |
   | Out of stock | "Out of stock" with **Remove** | Excluded from totals; blocks checkout |
   | Product archived or SKU removed | "No longer available" with **Remove** | Excluded; blocks checkout |

**Guest and signed-in bags:**

- A guest bag is stored server-side and identified by a random `palace_bag` httpOnly cookie (30 days). It holds no personal data.
- A signed-in bag belongs to `customer_id`. The guest cookie is ignored while signed in.
- **Merge rule** (decision D6, recommended): on sign-in, for each guest line, if the account bag has the same SKU, keep the **larger** quantity; otherwise add the line. Clamp to the stock and per-line limits. Then delete the guest bag and its cookie. Taking the larger quantity, rather than the sum, avoids silently doubling a jewellery item someone added on two devices.
- **Sign-out:** deletes the session, the `palace_bag` cookie and all account-scoped client state. The next page shows an empty guest bag. The account bag stays in the database for the next sign-in.
- **Account switching:** the old session is deleted before the new one is created, so no request can carry both identities.

Mobile: the bag page shows a sticky summary bar ("₹24,150 · Secure checkout") above the floating tab bar, and the drawer is full height. Empty: a bag icon, "Your bag is empty", and **Continue shopping**. Loading: the quantity stepper disables its line while saving. Failure: the line reverts with "Couldn't update quantity."

### 4.7 PIN serviceability (shared)

There is one server function, `DeliveryService.check(pin)`, returning `{pin, serviceable, fee, ruleVersion}`. It is exposed as `GET /catalog/delivery/{pin}`, with no auth, short cache, and per-IP rate limiting.

| Surface | UI |
| --- | --- |
| Product detail | Under **Add to bag**: **Check delivery** with the **Delivery PIN code** field and **Check**. Results: "Delivery available to 600001 · Delivery fee ₹150" or "Delivery free" or "We don't deliver to 110001 yet." The last PIN is remembered in a `palace_pin` cookie (PIN only) |
| Bag | Same component, sets the fee in the summary |
| Checkout | Uses the selected address PIN; not editable here |

Validation: exactly six digits, first digit 1–9. Invalid input shows "Enter a valid 6-digit PIN code" without calling the API. On API failure: "Couldn't check delivery right now." The bag still works and checkout retries.

Precedence (decision D8, recommended): an **active exact PIN rule** wins. Otherwise the **active `*` default rule** applies if present. Otherwise the PIN is not serviceable. An **inactive** exact PIN rule means not serviceable even if a default exists, so staff can block a PIN.

### 4.8 Staff · Delivery PIN codes (`/staff/shipping`) — Palace proposal

1. Staff nav: Overview, Products, Collections, **Shipping**.
2. Table: PIN code, delivery fee, status (**Active** / **Inactive**), last changed by, and last changed at. Search by PIN code, filter by status.
3. **Add PIN code** form: PIN code (or `*` for **All other PIN codes**), fee in ₹ (0 allowed, two decimals), active toggle, and a required **Reason**.
4. Row **Edit** uses the same form. Concurrent edits are rejected with "This PIN code changed since you opened it" (version check).
5. Row **History** drawer: a time-ordered list of created, fee changed (old → new), activated and deactivated events, with staff email and reason. The history is append-only.
6. **Bulk import** (optional, decision D9): paste CSV `pin,fee,active`, preview the diff, then apply with one reason.

Empty: "No delivery PIN codes yet. Customers can't check out until you add one." Failure: inline validation, with the form kept.

Permissions: Phase 2 staff have no roles, so any signed-in staff member can edit (decision D10). Every change records the staff email.

### 4.9 Checkout review (`/checkout`)

Entry is **Secure checkout** from the bag. Signed-out customers go to `/account/sign-in?next=/checkout`, and their bag merges on the way (4.6).

1. **Delivery address:** saved address cards (radio), with **Add new address** inline. A non-serviceable address is shown disabled with "We don't deliver to this PIN code yet."
2. **Review your order:** lines with name, variant, quantity, unit price and line total.
3. **Summary:** **Item total**, **Delivery fee**, tax per decision D11, and **Amount payable**. Note: "Quote valid for 15 minutes" (decision D12).
4. **Primary button (Phase 2):** **Continue to payment** is shown **disabled** with "Online payment opens soon." This stops at review, as Phase 2 requires. In Phase 3 it becomes the payment step.
5. **Changes:** each page load and address change requests a **new quote**. If the server reports the earlier quote is stale (price, stock, address or fee changed), the page shows a banner listing the changes ("Delivery fee for 600001 changed from ₹150 to ₹200"; "Classic Gold Band, Size 12 price updated") and an **Accept updated total** button. Phase 3 only accepts a quote the customer has seen.

Mobile: the order summary sits above the final action, as in the wireframe, with a sticky **Amount payable** bar. Empty bag → redirect to `/bag`. No serviceable address → the summary says "Add a deliverable address to see your total." Failure → "We couldn't prepare your total. Try again." with **Retry**.

---

## 5. Data changes (Flyway)

New migrations only. Applied migrations are never edited. All tables are in `palace`. Money is `numeric(14,2)` INR, computed with `BigDecimal` and no floating point.

| Migration | Changes |
| --- | --- |
| `V4__customer_link.sql` | `customer_link (customer_id pk fk, status text check (...), kuberangold_customer_id uuid unique null, wallet_eligible boolean null, checked_at, next_check_at, attempts int, last_error text null, linked_at null)`. Adds `customer.updated_at` |
| `V5__customer_address.sql` | `customer_address (id uuid pk, customer_id fk, full_name, mobile, line1, line2, landmark, city, state, pin char(6) check, is_default bool, deleted_at null, created_at, updated_at)`. Partial unique index: one default per customer where not deleted |
| `V6__wishlist.sql` | `wishlist_item (customer_id fk, product_slug fk, added_at, pk(customer_id, product_slug))` |
| `V7__bag.sql` | `bag (id uuid pk, customer_id uuid unique null fk, guest_token_hash text unique null, updated_at, check exactly one owner)`, `bag_line (bag_id fk, sku fk, quantity int check 1..5, added_unit_price numeric(14,2), added_at, pk(bag_id, sku))`. Cleanup of guest bags idle for more than 30 days |
| `V8__delivery_pin.sql` | `delivery_pin (pin varchar(6) pk check (pin = '*' or pin ~ '^[1-9][0-9]{5}$'), fee numeric(14,2) check >= 0, active bool, version int, updated_by text fk staff(email), updated_at)`, `delivery_pin_event (id identity, pin, event_type, previous_fee, fee, active, reason, staff_email, occurred_at)`. Events are written by the service in the same transaction (or by a trigger, as KuberanGold does) |
| `V9__checkout_quote.sql` | `checkout_quote (id uuid pk, customer_id fk, version int, address_id fk, pin, item_total, delivery_fee, tax_total, amount_payable, fingerprint text, created_at, expires_at)`, `checkout_quote_line (quote_id fk, sku, product_name, variant_label, unit_price, quantity, line_total)` |

Local synthetic seed (dev profile only, never production): `delivery_pin` rows `560001` ₹0 active, `600001` ₹150 active, `110001` ₹150 **inactive**, and **no** `*` default. Unlisted PINs are therefore not serviceable.

Migration verification: run `flyway migrate` on an empty database and on a copy of the current local database, then `flyway validate` and check the schema history.

---

## 6. API contracts

Customer endpoints use `Authorization: Bearer <session>` added by Next.js server actions from the httpOnly `palace_customer` cookie, as today. Responses use `Cache-Control: no-store`. Customer IDs **never** come from the request body.

### 6.1 Customer

| Method and path | Body / response |
| --- | --- |
| `GET /customer-api/session` | `{mobile, link: {status, linkedAt?}, counts: {bag, wishlist, addresses}}` (extended) |
| `POST /customer-api/session/otp/verify` | Unchanged response. The server runs the linking attempt and the guest-bag merge (header `X-Palace-Bag: <guest token>`) |
| `GET/POST /customer-api/addresses`, `PUT/DELETE /customer-api/addresses/{id}` | Address JSON. 404 for another customer's ID (not 403) |
| `GET /customer-api/wishlist`, `PUT/DELETE /customer-api/wishlist/{productSlug}` | Idempotent toggles |
| `GET /bag-api/bag`, `PUT /bag-api/bag/lines/{sku}` `{quantity}`, `DELETE /bag-api/bag/lines/{sku}` | Identified by the customer session **or** the `X-Palace-Bag` guest token. Response: `{lines: [{sku, name, variant, image, unitPrice, addedUnitPrice, quantity, available, notice?}], itemTotal}` |
| `GET /catalog/delivery/{pin}` | `{pin, serviceable, fee?, ruleVersion}` |
| `POST /customer-api/checkout/quotes` `{addressId, previousQuoteId?}` | `201 {quoteId, version, lines, itemTotal, deliveryFee, taxTotal, amountPayable, expiresAt, changes: [...]}`. `changes` lists the differences from `previousQuoteId`. `409` if a line is unavailable or the PIN is not serviceable, with reasons |
| `GET /customer-api/checkout/quotes/{id}` | Returns the quote if it is owned, unexpired **and** its fingerprint still matches current data; otherwise `409 {stale: true, changes}` |

The fingerprint is a SHA-256 of the sorted `(sku, quantity, unitPrice, stock>=quantity)` lines, `addressId`, `pin`, `deliveryFee`, `delivery_pin.version` and the tax rule version.

### 6.2 Staff

| Method and path | Purpose |
| --- | --- |
| `GET /shipping/staff/pins?query=&status=` | List |
| `POST /shipping/staff/pins` `{pin, fee, active, reason}` | Create |
| `PUT /shipping/staff/pins/{pin}` `{fee, active, reason, version}` | Update, `409` on a stale version |
| `GET /shipping/staff/pins/{pin}/events` | History |
| `GET /customer-api/staff/links?status=conflict` (optional) | Link support queue |

### 6.3 KuberanGold lookup (needs approval in both repositories)

Proposed KuberanGold endpoint: `POST /api/v1/internal/palace/customer-lookup`, authenticated with a Palace service credential (mTLS, or a rotated bearer secret held in each `.env`, decision D2), allow-listed to the Palace API host and rate-limited.

```json
// request
{ "mobile": "+919876543210", "palaceCustomerId": "uuid", "requestId": "uuid" }
// response 200
{ "result": "MATCH", "customerId": "uuid", "status": "ACTIVE", "walletPaymentsEligible": true }
{ "result": "NO_MATCH" }
```

Minimum data: no name, KYC detail or balance. Timeouts, 5xx and 401 map to `retry_pending` in Palace. KuberanGold logs the `requestId` for audit. Palace calls it through `KuberanGoldLookupClient`, an interface with `FixtureKuberanGoldLookupClient`, `HttpKuberanGoldLookupClient` and `DisabledKuberanGoldLookupClient` implementations.

New API packages: `customer` (link, addresses, wishlist), `bag`, `shipping`, `checkout`, following the conventions (`…Controller`, `…Service`, `…Repository`, `…Validator`).

---

## 7. Permissions and security checks

- All customer reads and writes filter by the session's `customer_id`. Tests try another customer's address, quote and bag line IDs and expect 404.
- Guest bag tokens are random, 32 bytes, stored hashed, and rotated (deleted) on merge.
- Sign-out deletes the session row and the `palace_customer` and `palace_bag` cookies. Every account page is `dynamic` / `no-store`.
- Staff and customer sessions stay separate: different tables, cookies and path prefixes.
- The KuberanGold credential lives only in the ignored `.env` and production secret store, never in the repository or web bundle.
- New configuration flags: `PALACE_KUBERANGOLD_LOOKUP_MODE` (`disabled` | `fixture` | `http`; production rejects `fixture`), `PALACE_KUBERANGOLD_LOOKUP_URL`, `PALACE_KUBERANGOLD_LOOKUP_SECRET`, and `PALACE_WALLET_PAYMENTS_ENABLED` (stays `false` in Phase 2). `DEVELOPMENT_OTP_PREVIEW_ENABLED` and the production OTP block are unchanged.

---

## 8. Build sequence

Each slice is independently reviewable, ending with `npm run build`, `mvn verify`, Flyway verification and a browser pass.

| # | Slice | Depends on | Local, synthetic | Needs production approval | Acceptance checks |
| --- | --- | --- | --- | --- | --- |
| 1 | **Linking** (`V4`, lookup client, fixture, link states, My Palace card) | — | Fixture mode, all five outcomes | KuberanGold endpoint, credential, eligibility rules, number reassignment policy (D1–D4) | Numbers ending 1/2/3/4/other give linked/ineligible/retry_pending/conflict/no_match. Sign-in succeeds when the lookup times out. Repeat sign-in does not duplicate or change a link. Signup creates only a Palace customer |
| 2 | **My Palace + Saved addresses** (`V5`) | 1 | Yes | Required address fields (D5) | CRUD works. Another customer's address ID → 404. Default rules hold. Mobile layout passes at 393px |
| 3 | **Wishlist** (`V6`) | 2 | Yes | — | Heart toggles and persists across sign-ins. Signed-out heart → sign-in → returns to the product. Header count is correct. Archived product shows "No longer available" |
| 4 | **Bag** (`V7`, drawer, `/bag`, merge) | 3 | Yes | Per-line limit (D7), merge rule (D6) | Guest adds 2 SKUs, signs in to an account holding 1 overlapping SKU, and the merged result follows the rule. Sign-out shows an empty bag. Customer B never sees customer A's bag. Price, stock and archive changes display notices |
| 5 | **Delivery PIN codes** (`V8`, staff screen, shared check on product/bag) | 4 | Synthetic rates | Real coverage, fees, default rule (D8) | Unsupported PIN, inactive PIN, `*` default, invalid input. Fee edit appears in history with actor and reason. Stale version → 409. Same answer on product page and bag |
| 6 | **Checkout review** (`V9`, quote service, `/checkout`) | 2, 4, 5 | Synthetic tax rule | Tax treatment (D11), quote expiry (D12) | Quote totals are exact. Changing price, stock, address or fee makes the quote stale and shows the changes. **Continue to payment** stays disabled. No order, reservation or payment rows are written |
| 7 | **Docs and review** | 1–6 | — | — | README "Phase 2 review" steps, update the phase table in `implementation-plan.md`, list open production decisions |

Estimated order of effort: 1 and 4 are the largest; 3 is the smallest.

---

## 9. Decisions for the owner

| # | Decision | Recommendation |
| --- | --- | --- |
| D1 | Approve adding the KuberanGold lookup endpoint (separate change in the KuberanGold repository) | Approve; build Palace against the fixture first |
| D2 | Service authentication between Palace and KuberanGold | Rotated shared bearer secret now; mTLS before launch |
| D3 | Show anything to the customer when the lookup is temporarily unavailable? | Show nothing; retry silently |
| D4 | Number reassignment: a linked number now maps to a different KuberanGold customer | Move to `conflict`, disable wallet, staff resolves |
| D5 | Required address fields | Name, mobile, house, street/area, city, state, PIN; landmark optional |
| D6 | Guest-bag merge rule | Keep the larger quantity per SKU, add new SKUs, clamp to stock |
| D7 | Maximum quantity per SKU line | 5 |
| D8 | PIN precedence and default | Exact active rule, then active `*` default, else not serviceable. Inactive exact rule blocks. Start with **no** default |
| D9 | Bulk CSV import for PIN codes in Phase 2? | Defer to after launch coverage is known |
| D10 | Staff roles for shipping changes | All staff in Phase 2; add roles before launch |
| D11 | Tax: are SKU prices GST-inclusive, and how is tax shown? | Treat prices as inclusive and show "Inclusive of all taxes" until the accountant confirms the rule |
| D12 | Quote expiry | 15 minutes |
| D13 | Guest checkout | No. Guests keep a bag, sign in at **Secure checkout** |
| D14 | Delivery fee messaging | No "Free shipping" claim until the fee table is approved (the current ticker mentions "Insured delivery" — confirm with the service highlights) |

---

## 10. Suggested changes beyond the brief

These are optional improvements I recommend while building Phase 2:

1. **Rename the mobile tab "My Account" to "My Palace"** so one term is used everywhere.
2. **Make the header Bag and Wishlist counts real** and hide the count badge at zero, as GRT and Jos show counts only as numbers.
3. **Turn the Bag popover into a slide-in drawer** that lists the lines and shows **Secure checkout**. Keep `/bag` as the full page.
4. **Add the PIN check to the product page now**, as Jos does with **Check Now**. It's the earliest point to tell a shopper you deliver to them, and it reuses the slice 5 service.
5. **Point Stores at a real `/stores` page** rather than `/#stores` once store data exists.
6. **Add `/account/orders` as an empty state** now, so the Phase 3 entry point is already where customers will look (Jos **Order History**).
7. **Show "Price updated" notices in the bag**, not only at checkout, so the change never surprises the customer at the last step.
8. **Add a staff "Customers" support view** (read-only link status and conflict queue) before wallet payment launches, so staff can resolve number reassignment cases.

---

## What shipped

Implemented on 2 December 2026 for local review with synthetic data.

| Slice | Delivered |
| --- | --- |
| 1 · Linking | `V4__customer_link.sql` with a link event history. `CustomerLinkService` runs after every verified OTP and when My Palace loads, with backoff of 1, 5 and 30 minutes. `KuberanGoldLookupClient` has disabled (default), fixture and HTTP implementations, selected by `PALACE_KUBERANGOLD_LOOKUP_MODE`. A My Palace card appears only for `linked`. Wallet wording also needs `PALACE_WALLET_PAYMENTS_ENABLED`, which stays off. Staff → Customers is a read-only view with masked mobile numbers |
| 2 · My Palace and addresses | `/account` with next action, link card, profile and counts. `/account/addresses` add, edit, remove (soft delete) and default rules, with an inline PIN check. The address limit is 10. `/account/orders` is an empty state. On phones the account menu becomes a row of chips |
| 3 · Wishlist | Hearts on product cards and product pages. A signed-out heart goes to sign-in and returns. `/wishlist` shows archived designs as "No longer available" |
| 4 · Bag | Guest bags behind an httpOnly random token. Customer bags. A drawer after **Add to bag**. `/bag` with a stepper, remove, move to wishlist, price, stock and availability notices, and a sticky phone total. Merge keeps the larger quantity per SKU. Sign-out clears the session, guest bag and remembered PIN cookies |
| 5 · Shipping | `V8__delivery_pin.sql`, a single `DeliveryService.check`, and `GET /catalog/delivery/{pin}`. Staff → Shipping has list, filter, add, edit with a version check, required reason and history. The synthetic seed is refused in production |
| 6 · Checkout review | `V9__checkout_quote.sql`. Quotes are versioned per customer with exact decimal totals, valid for 15 minutes and bound to a fingerprint of lines, prices, address, PIN rule and tax mode. A stale quote is replaced and its changes listed with **Accept updated total**. **Continue to payment** stays disabled |

**Verification.**

- `scripts/phase-2-api-check.mjs`: 48 API checks.
- A scripted headless-Chrome pass: 31 checks of the customer and staff flows at 1366px and 393px.
- The Next.js production build.
- `mvn verify` (the repository has no JUnit tests yet).
- Flyway: a fresh database migrated V1→V9 and revalidated on restart; the existing local database upgraded from V3.

**Differences from the plan.**

- **Rate limiting:** `GET /catalog/delivery/{pin}` has no per-IP rate limit yet. Storefront calls arrive from the Next.js server, so limiting belongs at the public edge before launch.
- **Guest bag cleanup:** idle guest bags (30 days) are removed at API startup rather than by a scheduled job.
- **Account switching:** signing in while already signed in ends the old session first. The sign-in page itself still sends a signed-in shopper to My Palace, so switching accounts starts with **Sign out**.
- **Homepage hearts:** homepage sample cards are not catalog products, so their heart links to the wishlist instead of saving.

**Still requires production approval.**

- **KuberanGold lookup:** the endpoint and credential (a change in the KuberanGold repository), and the eligibility rules.
- **Linking conflicts:** how staff resolve number reassignment and other conflicts. There is no resolve action yet.
- **Live delivery:** coverage, fees and any `*` rule.
- **Tax:** the GST treatment.
- **Staff roles:** for shipping changes.
- **Live SMS:** the provider and its policies.
