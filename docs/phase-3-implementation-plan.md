# Phase 3 implementation plan: orders, payments, staff roles and vendors

Status: **approved; step 1 (staff roles and team) and step 2 (vendors, stock receipts, stock ledger) step 3 (Billing & Shipping, placing orders, reservations and expiry) step 4 (payment page and local test gateway), step 5 (Manual payment, staff Payments, Staff → Settings) step 6 (My Orders, order timeline, staff Orders, Release for packing) and step 7 (KuberanGold Wallet, tested against local KuberanGold) built** (2 December 2026). Step 8, the real gateway, moved to launch readiness (Phase 5) on the owner's decision: the prototype runs on the local test gateway. The Home / Work address label (D5) moves to Phase 4 step 1. All open questions were answered in chat (section 10). No application code, migration or configuration changes until the owner approves building.

Phase 3 lets a customer turn the server-priced checkout review from Phase 2 into an order. They pay, and they see the result in My Palace → My Orders. Staff get roles, vendors, stock receipts and a payment review queue. Packing, dispatch, tracking, cancellations and refunds stay in Phase 4. The existing KuberanGold jewellery shop keeps running until the approved cutover.

## 1. Decisions already made in chat

| # | Decision | Owner's answer |
| --- | --- | --- |
| 1 | Payment page layout | A left-hand list of payment methods, the selected method in the middle and a summary on the right, with a bottom bar counting down the hold. This follows the layout the owner showed from a travel site's payment page, in Palace's own theme, fonts, icons and wording. No third-party logos, code or images are copied. |
| 2 | Gateway for UPI, card and net banking | A **local test gateway** now. A real gateway's secure embedded fields plug in later behind the same page. |
| 3 | Where KuberanGold Wallet payment lives | **Palace checkout**, as a payment method for linked, eligible customers. Adding money to the wallet stays in KuberanGold. |
| 4 | Manual payment | The last payment method. The customer pays by bank transfer or UPI to Palace, then submits the **UTR only**, with no screenshot. Staff approve or reject it. |
| 5 | How long a Manual payment holds stock | **Until staff decide**, counted from when the UTR is submitted |
| 6 | Who approves payments | Staff **roles and access**, with an **Admin** role that has every permission |
| 7 | How roles work | Admin creates and edits roles. Palace starts with seeded roles that Admin can edit or **reset to default**. |
| 8 | Seeded roles | Admin, Catalog manager, Inventory & vendors, Accounts, Store / fulfilment, Customer support |
| 9 | What "vendor" means | Assumed: **suppliers Palace buys stock from**, recorded by staff. Not sellers who log in (that would be a marketplace). |
| 10 | Order of work | This plan first, then build in the order in section 9 |
| 11 | Reference numbers | Every record people see gets an incrementing **KP** number that never resets (section 5.1) |

## 2. Reference findings

| Source | What it shows | Evidence |
| --- | --- | --- |
| Jos Alukkas checkout (the owner's saved copy of the live site's scripts) | "Billing & Shipping", "Shipping Address", "Billing Address", "Address Type" with "Home (All day Delivery)" / "Work (Delivery between 10am - 5pm)", "Secure Payment", and "Secure shipping service is only available within India." | Saved scripts in `~/Downloads/Jos Alukkas Online_…_files/` (not in the repo) |
| Jos Alukkas payment | A PhonePe gateway (the scripts call `Payment/Phonepe/Initiate/`); their own "Digi Wallet", which asks "Kindly verify your account with One Time Password for using Digi wallet"; coupons and gift cards | Same scripts |
| Jos Alukkas order status | Order Placed → Payment Confirmed → Order Processed → Order Dispatched → Order Delivered, with "Ordered On :", "Delivery Expected on :", "Delivered on :" and an empty state "Your Order is empty!" | Same scripts |
| Tanishq | Cards, net banking and cash on delivery. **Track Order** for guests uses an email and order number; signed-in shoppers use order history. | [Payment options](https://bkck-074.dx.commercecloud.salesforce.com/s/Tanishq/payment-options.html), [Help FAQs](https://bkck-029.dx.commercecloud.salesforce.com/s/Tanishq/help-faqs.html?lang=en_IN). These are Salesforce mirror copies; recheck them on tanishq.co.in. |
| Malabar Gold & Diamonds | Cancelling before dispatch costs 2%; refunds go back to the original payment method within 10 business days (Phase 4 input) | [Cancellation policy](https://malabargoldanddiamonds.com/cancellation-policy.html) |
| Travel site payment page (the owner's screenshots) | Tabs for UPI (Scan QR & Pay), Credit Card, Debit Card, Net Banking (popular bank tiles plus "Other banks"), EMI, Mobile Wallet and Gift Vouchers; a "Payment Details" box ending in "You Pay"; a booking summary; contact details with Edit; "Your session will expire in 9 min 15 sec" | Screenshots in chat. Layout reference only. |

Still to check before Phase 3 is signed off: payment and order labels on Joyalukkas, Kalyan/Candere, GRT and Lalithaa. They don't change the scope; they may change wording.

## 3. Naming

| Concept | Customer label | Staff label | Route |
| --- | --- | --- | --- |
| Address and billing step | **Billing & Shipping** | — | `/checkout` (Phase 2 review, extended) |
| Payment page | **Payment** | — | `/checkout/pay/[orderNumber]` |
| Order (once placed) | **Order** `KP-ORD-000123` | Order | `/account/orders/[orderNumber]`, `/staff/orders/[orderNumber]` |
| Held stock | "Your items are reserved for 14 min 32 sec" | **Reserved** | — |
| Payment methods | **UPI**, **Card**, **Net Banking**, **KuberanGold Wallet**, **Manual payment** | Same | — |
| Bank transfer reference | **Transaction reference (UTR)** | UTR | — |
| Payment states | **Payment pending**, **Payment under review**, **Payment confirmed**, **Payment failed**, **Payment not received** | Same, plus **Awaiting verification** for the queue | — |
| Supplier | — | **Vendor** | `/staff/vendors` |
| Goods arriving from a vendor | — | **Stock receipt** | `/staff/stock-receipts` |
| Staff permissions | — | **Roles** and **Staff** | `/staff/roles`, `/staff/team` |
| Payment queue | — | **Payments** | `/staff/payments` |

"Bag" stays the customer term (Phase 2). "Stock" means SKU inventory only.

## 4. Screens

### 4.1 Billing & Shipping (extends the Phase 2 checkout review)

- **Shipping address:** the existing saved-address picker.
- **Billing address:** "Same as shipping address", ticked by default. Unticking it shows the picker again. The GST invoice in Phase 4 needs a billing address.
- **Button:** **Continue to payment** re-checks the quote (price, stock, PIN code fee). If anything changed, it shows the Phase 2 change list and stays on the page. If nothing changed, it **places the order** (section 4.3) and opens the payment page.
- **Phone:** the same flow. The total sits in the existing sticky bottom bar.
- **Failure:** "Some items are no longer available", with each line marked, and the bag is not cleared.

### 4.2 Payment page (`/checkout/pay/[orderNumber]`)

Desktop layout: a **Payment method** heading with a card icon, then three columns.

1. **Left list:** UPI · Card · Net Banking · KuberanGold Wallet (only shown when the customer is linked, eligible and wallet payment is switched on) · **Manual payment** (always last). The selected item is white with a gold bar on the left.
2. **Middle panel:**
   - **UPI:**
     - "Scan QR & Pay": the QR is blurred until the customer clicks **View QR**, which starts that payment attempt
     - or "Pay using UPI ID" with a **Verify** step
   - **Card:**
     - a note: "Please make sure online transactions are enabled on your card"
     - card number, name on card, expiry month and year, CVV
     - "Save card securely" (tokenised by the gateway; RBI rules)
     - With the test gateway, only published test numbers are accepted. With a real gateway, these become the gateway's embedded fields, so card data never reaches Palace.
   - **Net Banking:** six popular banks as radio tiles showing **bank names** (no copied logos), then an **Other banks** dropdown
   - **KuberanGold Wallet:**
     - "Available balance ₹…" and "Amount to pay ₹…"
     - **Send OTP** to the verified mobile, then **Pay from wallet**
     - If the balance is short: "Your balance doesn't cover this order. Choose another payment method." (no split payments, decision D3)
   - **Manual payment:**
     - Palace's bank account (name, number, IFSC, bank) and UPI ID, each with **Copy**
     - "Pay exactly ₹…"
     - fields: **Transaction reference (UTR)** (required), **Payment date** (default today), **Amount paid** (default the order total), **Paid from** (optional)
     - **Submit for verification**
   - Under every method: the amount and a gold **Pay now** button. The terms line is added once Palace has Terms and Privacy pages.
3. **Right column:**
   - **Payment details:** bag total, delivery fee, **You pay**
   - **Order summary:** photo, name, size and quantity for each line
   - **Delivery details:** name, mobile, address, with a **Change** link that returns to Billing & Shipping
4. **Bottom bar** (dark): "Your items are reserved for 14 min 32 sec". At zero: "Your reservation has ended", the order is marked **Expired** and stock is released, with a button **Back to bag**.

Phone: the method list becomes a horizontal scroll of chips above the panel. The summary collapses into "You pay ₹… · View details". The reservation bar sits above the Pay button.

States:
- **Loading:** a skeleton of the panel. **Pay now** is disabled while a payment starts.
- **Pending** (UPI with no callback yet): "Waiting for confirmation from your bank…" with a spinner, checked every 5 seconds, with a 10-minute limit.
- **Failure:** "Payment failed. No money was taken." or the gateway's reason, then **Try again**. The same order is kept, never a duplicate.
- **Expired:** the reservation has ended, so the order shows "Expired" and the page offers **Back to bag**.

### 4.3 Order placed and result pages

- **Payment confirmed:** a confirmation page at `/account/orders/[n]?placed=1`: "Thank you! Your order is placed", the order number, what happens next and **View order**.
- **Manual payment submitted:** "We've received your payment details. We'll confirm your payment after checking our bank statement." The status shows **Payment under review**.
- **Payment failed:** stays on the payment page with **Try again** (see above).

### 4.4 My Orders and Order details

- **My Orders** (the existing page): one card per order showing the order number, "Ordered on", item photos, total and a status chip. Empty state: the existing illustration. Loading: skeleton cards.
- **Order details:**
  - a status timeline. In Phase 3 it reaches **Order placed → Payment confirmed**, or **Payment under review / Payment failed / Payment not received / Expired**. Phase 4 adds Processed, Dispatched and Delivered.
  - the items, shipping and billing addresses, payment method with its reference, and the price breakdown
  - **Pay now** while payment is still possible

### 4.5 Staff: Roles and Staff

- **Roles** (`/staff/roles`):
  - a list of roles with how many staff have each
  - opening a role shows a grid of permissions (section 7) with checkboxes; **Save** requires a reason
  - seeded roles have **Reset to default**; custom roles can be deleted when nobody has them
- **Admin rules:**
  - Admin always has every permission and can't be edited or deleted
  - at least one Admin must always exist
- **Staff** (`/staff/team`): invite a staff member by email and role, change their role, or deactivate them. Deactivating ends their sessions.
- **First Admin (server bootstrap):** on startup, `StaffAccountBootstrap` reads `PALACE_STAFF_EMAIL` and `PALACE_STAFF_PASSWORD` (14 to 72 characters) from the server's `.env`.
  - If no staff account has that email, it creates one as **Admin** and records "created by server bootstrap" in the staff history.
  - If the email already exists, it changes nothing: it never resets passwords and never changes or removes roles, so restarts are safe.
  - Migration V11 makes existing staff accounts Admin.
  - **Recovery:** if every Admin is locked out, someone with server access sets a new email and restarts. Server access already means full control, so this adds no new risk.
- **Adding other staff:** Admin opens Staff → Team, enters the email, name and role, plus a **temporary password**, because Palace doesn't send email yet. The new staff member must set their own password at first sign-in. Deactivating a staff member ends their sessions at once.

### 4.6 Staff: Vendors and Stock receipts

- **Vendors:** list, search and an active/inactive filter. Each vendor has a name, GSTIN (format-checked), contact person, phone, email, city, notes and an active flag. A vendor can only be deactivated, never deleted, once it has receipts.
- **Stock receipts:**
  - **New receipt:** vendor, supplier invoice or reference number, received date, and lines of SKU plus quantity (optionally the cost per unit, decision D6). **Save** adds the stock and records each movement.
  - A saved receipt can't be edited. A mistake is fixed with a **stock adjustment** that needs a reason.
- **SKU stock history** on the product editor: receipts, adjustments, reservations, releases and sales, with who made each and when.

### 4.7 Staff: Payments and Orders

- **Payments → Awaiting verification:**
  - each row shows the order number, customer (masked mobile), amount due, amount entered, UTR, date paid and how long it has waited
  - **Approve:** staff enter the **amount received**. If it doesn't match the amount due, Palace blocks approval and suggests rejecting it as "amount short".
  - **Reject:** a reason ("Not found in bank statement", "Amount short", "Duplicate reference", "Other"), with a note
  - a UTR can be approved only once across all orders
  - every decision records the staff member, the time and a note
- **Payments → Gateway exceptions:** attempts still pending after 30 minutes, or where the gateway's notice and Palace's record disagree. Staff can **Recheck with gateway**.
- **Orders:** a list filtered by status. The order detail shows the payment history and status events. **Release for packing** moves an order on to Phase 4.

## 5. Data changes (new Flyway migrations; applied migrations are never edited)

| Migration | Contents |
| --- | --- |
| `V11__staff_roles.sql` | Reference sequences and `reference` columns for customers and staff (section 5.1); `staff_role` (id, name, is_admin, is_seeded, permissions text[], updated_by, updated_at), `staff_role_event`; adds `role_id` and `active` to `staff`. Seeds the six roles; existing staff become Admin. |
| `V12__vendors.sql` | `vendor`, `vendor_event` |
| `V13__stock_ledger.sql` | `stock_receipt` (vendor_id, supplier_reference, received_on, created_by), `stock_receipt_line` (sku, quantity, unit_cost nullable), and `stock_movement` (sku, change, kind `receipt / adjustment / reserve / release / sale`, reference, reason, actor, at). `variant.stock` stays the available count; every change to it writes one movement in the same transaction. |
| `V14__orders.sql` | `customer_order` (number, customer_id, quote_id, status, totals, shipping and billing address snapshots, reserved_until, placed_at), `customer_order_line` (sku, product snapshot, unit price, quantity), `customer_order_event` |
| `V15__payments.sql` | `payment` (reference KP-PAY, order_id, method, status `started / pending / succeeded / failed / cancelled`, amount, provider, provider_reference, idempotency_key unique per order, instrument label, failure_reason, hold_until, needs_refund), `payment_event` (provider_event_id UNIQUE, so a repeated callback is ignored). Built in step 4. |
| `V16__manual_payments.sql` | `manual_payment` (payment_id, utr, paid_on, amount_entered, paid_from, decided_by, decision, decision_reason, amount_received). Partial unique index on `utr` where `decision = 'approved'`. Built in step 5, which also adds the order status `payment_rejected` ("Payment not received"). |
| `V17__palace_settings.sql` | `palace_setting` for the bank account details shown under Manual payment, edited by Admin, with `palace_setting_event`. Starts empty and switched off. Built in step 5. |
| `V18__order_release.sql` | `released_at`, `released_by` and a staff-only `release_note` on `customer_order`, allowed only on paid orders. Built in step 6. |
| `V19__address_type.sql` | Adds `address_type` (`home` / `work`) to `customer_address` (D5) |

### 5.1 Reference numbers

Primary keys stay UUIDs. Each table below also gets a `reference` column filled from its own PostgreSQL sequence, unique and never reused. Staff and customers search, read out and print these numbers; URLs use them instead of UUIDs.

| Record | Format | Example |
| --- | --- | --- |
| Order | `KP-ORD-` + 6 digits | KP-ORD-000001 |
| Payment (any method) | `KP-PAY-` + 6 digits | KP-PAY-000001 |
| Customer | `KP-CUS-` + 6 digits (existing customers numbered in sign-up order) | KP-CUS-000001 |
| Vendor | `KP-VEN-` + 4 digits | KP-VEN-0001 |
| Stock receipt (goods received note) | `KP-GRN-` + 6 digits | KP-GRN-000001 |
| Staff | `KP-STF-` + 3 digits | KP-STF-001 |

Numbers grow past the padding when they need to (KP-STF-1000). A cancelled or expired order keeps its number, so there can be gaps; that's expected.

Order statuses: `pending_payment` → `payment_under_review` (Manual payment) → `paid`, plus `payment_failed` (retry allowed while reserved), `expired` and, in Phase 4, `cancelled`.

## 6. API contracts

| Endpoint | Who | Notes |
| --- | --- | --- |
| `POST /customer-api/orders` `{quoteId, billingSameAsShipping, billingAddressId}` | Customer | Rechecks the quote and reserves stock. Repeating it with the same quote returns the **same order** (idempotent). Returns 409 with the change list if the quote is out of date. |
| `GET /customer-api/orders`, `GET /customer-api/orders/{number}` | Customer | The customer's own orders only; anyone else's returns 404 |
| `POST /customer-api/orders/{n}/payments` `{method, idempotencyKey, …}` | Customer | Starts an attempt. Test gateway: returns a redirect or QR payload. Wallet: needs `otpChallengeId` and `code`. |
| `POST /customer-api/orders/{n}/manual-payment` `{utr, paidOn, amount, paidFrom}` | Customer | Moves the order to `payment_under_review`, with no reservation expiry |
| `POST /payments-api/test-gateway/callback` | Test gateway | Signed with a local secret. The real gateway's webhook later uses the same path pattern with the provider's signature check. |
| `GET/POST /staff-api/roles…`, `/staff-api/team…` | `staff.manage` | Includes reset-to-default |
| `GET/POST /staff-api/vendors…`, `/staff-api/stock-receipts…` | `vendors.manage`, `stock.receive` | |
| `GET /staff-api/payments?state=awaiting`, `POST …/{id}/approve`, `POST …/{id}/reject` | `payments.approve` | Requires amount received and reason; the UTR must be unique |
| `GET /staff-api/orders…`, `POST …/{n}/release` | `orders.view`, `orders.release` | |

Every staff endpoint checks the permission on the server. Hiding buttons in the web app is for convenience only.

## 7. Permissions and seeded roles

| Permission | Admin | Catalog manager | Inventory & vendors | Accounts | Store / fulfilment | Customer support |
| --- | --- | --- | --- | --- | --- | --- |
| `catalog.manage` (products, collections, prices) | ✓ | ✓ | | | | |
| `stock.adjust` | ✓ | ✓ | ✓ | | | |
| `stock.receive`, `vendors.manage` | ✓ | | ✓ | | | |
| `vendors.cost.view` (if D6 is yes) | ✓ | | ✓ | ✓ | | |
| `orders.view` | ✓ | | | ✓ | ✓ | ✓ |
| `orders.release` | ✓ | | | ✓ | ✓ | |
| `payments.approve` | ✓ | | | ✓ | | |
| `shipping.manage` (PIN codes, fees) | ✓ | | | | ✓ | |
| `customers.view` (masked) | ✓ | | | ✓ | | ✓ |
| `settings.manage` (bank details shown to customers) | ✓ | | | | | |
| `staff.manage` (roles and team) | ✓ | | | | | |

## 8. Palace and KuberanGold

| | Palace owns | KuberanGold owns |
| --- | --- | --- |
| Orders, reservations, stock, vendors | ✓ | |
| Test and real gateway payments for Palace orders | ✓ | |
| Manual payment review | ✓ | |
| Wallet balance, authorisation, debit and ledger | | ✓ |
| Wallet payment reference against the Palace order | ✓ (stored) | ✓ (issued) |

Wallet payment flow:
1. Palace re-verifies the customer's mobile number with a Palace OTP.
2. Palace calls KuberanGold's debit API with the stable KuberanGold customer ID, the amount, the Palace order number and an idempotency key.
3. KuberanGold debits once and returns a reference, which Palace stores.

KuberanGold needs to provide a **balance** endpoint and a **debit** endpoint (idempotent, server-to-server, using a secret). Until it does, Palace uses a local fixture, as it does for account linking. Wallet top-ups stay in KuberanGold.

## 9. Build order and acceptance checks

| Step | Builds | Depends on | Acceptance checks | Local with synthetic data? |
| --- | --- | --- | --- | --- |
| 1 | Staff roles, team, permission checks on every existing staff endpoint | — | Admin can do everything. Catalog manager gets 403 on shipping. The last Admin can't be removed. Reset to default restores the seeded permissions. | Yes |
| 2 | Vendors, stock receipts, stock ledger, adjustments with reason | 1 | A receipt adds stock and writes movements. A deactivated vendor can't be chosen. A saved receipt is read-only. | Yes |
| 3 | Billing & Shipping, place order, reservation and expiry job | 2, Phase 2 quotes | Repeating a request gives the same order. Two customers can't reserve the last item. Expiry releases stock. An out-of-date quote returns 409 with changes. | Yes |
| 4 | Payment page layout and test gateway for UPI, card and net banking | 3 | Success marks the order paid. Failure allows **Try again** on the same order. A duplicate callback is ignored. A pending payment resolves by polling. The page works on phones. | Yes |
| 5 | Manual payment and the staff Payments queue | 1, 3 | A submitted UTR holds stock until staff decide. Approval needs matching amounts. A reused UTR is refused. Rejection releases stock and tells the customer. | Yes |
| 6 | My Orders, order details, staff Orders, release for packing | 3–5 | The customer sees each state. Staff see the full history. Release needs `orders.release`. | Yes |
| 7 | KuberanGold Wallet payment | 3, KuberanGold APIs | A fixture balance covers the total, the OTP is required and the debit happens once. The option is hidden when the switch is off or the balance is short. | Fixture locally. **Production needs KuberanGold's APIs and approval.** |
| 8 | Real gateway (**moved to Phase 5**) | 4 | The same checks against the provider's test mode, plus a webhook signature test | **Needs a merchant account and keys** |

## 10. Decisions settled in chat

| # | Question | Owner's decision |
| --- | --- | --- |
| D1 | How long card, UPI and net banking payments hold stock | **15 minutes** from placing the order. A gateway payment still pending at expiry keeps the hold until the gateway answers, for at most 24 hours. |
| D2 | Manual payment before the UTR is submitted | **15 minutes**, then held **until staff decide** once the UTR is submitted |
| D3 | Split payments (wallet plus gateway) | **Not at launch.** The wallet option shows only when its balance covers the whole total. |
| D4 | Cash on delivery | **Not offered** |
| D5 | Address type | **Home / Work label only**, with no delivery time windows |
| D6 | Vendor cost per unit on receipts | **Optional**, visible only with `vendors.cost.view` (Admin, Inventory & vendors, Accounts) |
| D7 | Long-waiting Manual payments | Stay held; **flagged overdue after 48 hours** in Staff → Payments. Nothing is automatic. |
| D8 | Reference numbers | **KP-ORD-000001** style for every record (section 5.1) |
| D9 | Direct stock editing on the product page | Becomes **stock adjustment with a reason**; every change is recorded in the SKU's stock history |
| D10 | Bank details for Manual payment | **Staff → Settings, Admin only**, with each change recorded. Placeholders locally. |
