# Kuberangold Palace

Palace is a standalone jewellery commerce project with its own theme, database, and deployment.

## Repository layout

| Path | Purpose |
|---|---|
| `apps/web` | Palace storefront, customer account, and staff workspace |
| `apps/api` | Palace authentication, catalog, shipping, orders, payments, and fulfillment |
| `packages/brand` | Palace design tokens and approved brand assets |
| `infra` | Local services and deployment configuration |
| `docs` | Product decisions and implementation plan |

The storefront and authenticated staff catalog are implemented for local Phase 1 review. See [the implementation plan](docs/implementation-plan.md) for the build sequence and integration boundaries.

## Run locally

Use Node.js 26, a JDK compatible with Java 25, Maven, and Docker Compose. Run these commands from the Palace repository root in PowerShell.

```powershell
if (-not (Test-Path .env)) {
  (Get-Content .env.example -Raw).Replace('PALACE_DB_PASSWORD=', "PALACE_DB_PASSWORD=$([guid]::NewGuid().ToString('N'))") | Set-Content .env
}
docker compose --env-file .env -f infra/docker-compose.yml up -d --wait postgres
```

In a terminal for the API:

```powershell
cd apps/api
mvn.cmd spring-boot:run
```

In a separate terminal for the storefront:

```powershell
cd apps/web
npm.cmd ci
npm.cmd run dev
```

- Storefront: http://127.0.0.1:3001
- Public catalog: http://127.0.0.1:3001/shop
- Staff entry point: http://127.0.0.1:3001/staff/sign-in
- API health: http://127.0.0.1:8081/actuator/health
- Palace PostgreSQL: 127.0.0.1:5434

### Phase 1 catalog review

Set a development email and password in the ignored root `.env` using `PALACE_STAFF_EMAIL` and `PALACE_STAFF_PASSWORD` before starting the API. That account is created as **Admin** (every permission). Admin adds other staff in **Staff → Team** with a role and a temporary password, which they must replace at first sign-in. **Staff → Roles** controls what each role can do; the ready-made roles (Catalog manager, Inventory & vendors, Accounts, Store / fulfilment, Customer support) can be edited and reset to their defaults. Run `node scripts/staff-roles-check.mjs .env` to check the access rules.

Stock changes only through **Staff → Stock receipts** (goods received from a vendor in **Staff → Vendors**) and adjustments with a reason in **Staff → Stock**; the product editor shows stock read-only. Every change is a row in the SKU's stock history. Run `node scripts/stock-check.mjs .env` to check vendors, receipts, adjustments and their permissions.

At checkout (**Billing & Shipping**), **Continue to payment** places an order (`KP-ORD-000001`) from the reviewed quote and reserves its items for 15 minutes; the payment page at `/checkout/pay/<order number>` counts the hold down. An order that isn't paid in time is expired and its stock released by a background job (every 30 seconds, `palace.orders.expiry-check-ms`). Placing a new order releases the customer's earlier unpaid one. Run `node scripts/order-check.mjs .env` to check placing, idempotency, the last-item race and expiry; it creates synthetic customers.

The payment page offers UPI (QR or UPI ID), Card and Net Banking through a **local test gateway** while `PALACE_TEST_GATEWAY_ENABLED=true` (refused by the production profile). Its page at `/checkout/test-gateway/<payment>` stands in for the bank or card page: **Approve** or **Decline** sends a signed callback (HMAC-SHA256, `PALACE_TEST_GATEWAY_SECRET` or a random secret per API start) to `/payments-api/test-gateway/callback`, the path a real gateway's webhook will use. Test cards: `4111 1111 1111 1111` and `5555 5555 5555 4444` are approved, `4000 0000 0000 0002` is declined; other numbers are refused, and only the brand and last four digits are stored. A failed payment keeps the reservation for **Try again**; a pending UPI request holds the items until the bank answers (up to 24 hours); money that arrives after an order is paid or expired is flagged for refund. Run `node scripts/payment-check.mjs .env` to check these rules.

**Manual payment** (always the last method) appears once an Admin fills in Palace's bank account and UPI ID in **Staff → Settings** and switches it on; settings start empty, and every change is recorded with a reason. The customer pays, then submits the transaction reference (UTR), payment date, amount and optionally where they paid from. The order becomes **Payment under review** and its items stay reserved until staff decide. In **Staff → Payments** (`payments.approve`: Admin and Accounts) staff approve with the amount received, which must equal the order total, and a note, or reject with a reason the customer sees; rejection ends the order as **Payment not received** and releases its stock. A UTR can't be submitted twice unless it was rejected, and an approved UTR can never be reused. Waits over 48 hours are flagged overdue. Run `node scripts/manual-payment-check.mjs .env` to check these rules; it fills Settings with obviously fake test bank details, which must be replaced before launch.

**My Orders** lists each order as a card with photos, total and status, and **Pay now** while payment is still possible. Order details show a status timeline: Order placed, then the payment outcome, then **Being packed** once staff release it; Phase 4 continues it through packing, dispatch and delivery. **Staff → Orders** (`orders.view`) filters by stage (ready to release, released, awaiting payment, under review, closed, refund needed), searches by order, customer or SKU, and shows each order's payments, stock movements and full history with who did what. **Release for packing** (`orders.release`: Admin, Accounts, Store / fulfilment) works once, only on paid orders, and takes an optional staff-only note. Run `node scripts/order-release-check.mjs .env` to check these rules.

**KuberanGold Wallet.** With `PALACE_KUBERANGOLD_LOOKUP_MODE=http`, Palace links customers through KuberanGold's `/api/v1/integrations/palace/customer-lookup`. With `PALACE_WALLET_PAYMENTS_ENABLED=true` and `PALACE_KUBERANGOLD_WALLET_URL`, a linked customer sees **KuberanGold Wallet** first on the payment page, with the live available balance. KuberanGold decides eligibility (active account, verified KYC) and debits the full order total only, keyed by the KP-PAY reference; Palace stores KuberanGold's transaction ID. If KuberanGold's answer is lost, the payment stays pending with the items reserved, and a job checks KuberanGold by reference every 30 seconds until it knows whether the debit happened. `PALACE_KUBERANGOLD_LOOKUP_SECRET` must equal KuberanGold's `KUBERANGOLD_PALACE_SERVICE_SECRET`. With both apps running, run `node scripts/kuberangold-wallet-check.mjs .env [mobile]`; the optional mobile is a synthetic KuberanGold customer with verified KYC and funds, which adds the paid-order checks. The password must be at least 14 characters and at most 72 UTF-8 bytes. Bootstrap creates the staff record if the email is new. Keep the same password for later sign-ins.

**Fulfilment and after-sales (Phase 4).** Saved addresses carry a **Home** or **Work** label. An Admin fills in the seller details for invoices in **Staff → Settings** (legal name, address, state, GSTIN, PAN). In **Staff → Orders**, a released order goes through the **pack checklist** (each piece's BIS HUID, optional for now), then **Dispatch** with carrier, AWB, tracking link and expected date, which issues the tax invoice (KP-INV). Delivery updates follow: In transit, Out for delivery, Delivered, Delivery failed, then Reattempt or Return to Palace. Orders not delivered by their expected date are flagged **Delayed**. Customers see a tracking card, the timeline, **Download invoice** and a **New update** badge in My Orders. Customers or staff can **cancel** until dispatch, and the full amount is refunded. Customers can **return** items for 7 days after delivery. Staff approve or reject, record the pickup, then restock or write off each item, which issues a credit note (KP-CRN) and refunds the items. Refunds (KP-REF) go back to the original method: the test gateway, the KuberanGold Wallet (KuberanGold `POST /wallet/credits`) or a bank transfer that Accounts record. **Staff → Refunds** shows pending, failed (with **Retry**) and done refunds, plus payments flagged Refund needed. Permissions: `orders.fulfil`, `orders.cancel`, `returns.manage`, `refunds.issue`. Run `node scripts/fulfilment-check.mjs .env` and, with KuberanGold running, `node scripts/after-sales-check.mjs .env`.

On macOS or Linux, start PostgreSQL from the repository root with `docker compose --env-file .env -f infra/docker-compose.yml up -d --wait postgres`. Run `mvn spring-boot:run` from `apps/api` with JDK 25 and `npm run dev` from `apps/web`. The API applies Flyway migrations to Palace’s own database. The web app uses `http://127.0.0.1:8081` for server-to-server requests by default. Set `PALACE_API_URL` for a different local port.

For a local production build over HTTP, start the web server with `PALACE_INSECURE_LOCAL_STAFF_COOKIE=true npm start`. Use HTTPS and the default secure cookie for a deployed environment.

Open **Staff sign-in**, choose **Products**, and create a draft with a name, category, and sample specifications. Add the photo `/images/samples/gold-band.jpg` with descriptive alt text and create two distinct SKUs with different fixed prices and stock. Save the draft, use **Preview saved product**, then change the status to Published and add a reason. Use **Collections** to group and order published products. Payments and orders are scheduled for Phase 3.

### Local customer OTP preview

Set `PALACE_CUSTOMER_CONSOLE_OTP_ENABLED=true` in the Palace root `.env` to enable development mobile sign-in. Set `DEVELOPMENT_OTP_PREVIEW_ENABLED=true` to show a copyable code toast on `/account/sign-in`. With the preview flag off, the development code appears in the API console. Restart the Palace API after changing these settings.

**Creating an account** (`/account/sign-up`) is step by step: mobile number, OTP, create password, then name and email. **Sign in** (`/account/sign-in`) takes a mobile number or email with the password, or **Sign in with OTP**. A shopper who signs in by OTP without a password or profile is offered those steps, with **Skip for now**. **Forgot password** (`/account/forgot-password`) verifies the mobile number by OTP, then sets a new password and ends other sessions. Five wrong passwords lock password sign-in for 15 minutes; OTP sign-in still works. Changing an existing password needs an OTP verified in the last 10 minutes.

Both switches default to false. The production profile rejects this delivery path even when the flags are true. Development challenges last five minutes, are single-use, and are replaced after a successful resend. Restarting the API invalidates outstanding development codes. Signing in or signing up creates only a Palace profile. Live SMS remains pending.

### Phase 2 review: accounts, bag, shipping and checkout review

Phase 2 ends at a server-priced checkout review. No order, stock reservation, payment or wallet debit is created. See [the Phase 2 plan](docs/phase-2-implementation-plan.md) for the approved decisions.

Add these to the ignored root `.env` for local review, then restart the API:

```
PALACE_KUBERANGOLD_LOOKUP_MODE=fixture
PALACE_SYNTHETIC_DELIVERY_PINS_ENABLED=true
```

Both default to off and the production profile refuses them. `PALACE_WALLET_PAYMENTS_ENABLED` stays `false` until Phase 3.

**KuberanGold linking (synthetic).** After a verified OTP, Palace looks up the number. The fixture answers by the number's last digit:

| Last digit | Outcome | My Palace |
| --- | --- | --- |
| 1 | Linked (active, eligible) | "KuberanGold account · Linked" |
| 2 | Ineligible (inactive) | Nothing shown |
| 3 | Lookup unavailable, retried later | Nothing shown; sign-in still works |
| 4 | Shared ID: the first number links, any other number ending in 4 is a conflict | Nothing shown; listed for staff |
| other | No match | Nothing shown |

**Synthetic delivery PIN codes.** 560001 is free, 600001 costs ₹150, 110001 is inactive, and there is no `*` rule, so unlisted PIN codes are not serviceable. Staff change them at **Staff → Shipping**. Every change needs a reason and appears in the PIN code's history.

**Walk-through.**

1. As a guest, open the sample ring. Use **Check delivery** with 110001, then 600001. Choose a size and **Add to bag**. The bag drawer opens and the header count updates.
2. Open **Bag**. Change the quantity, then choose **Secure checkout**. You are asked to sign in and returned to checkout afterwards. The guest bag merges into the account bag: for a SKU in both, the larger quantity is kept.
3. At checkout, add an address. The PIN code is checked as you type. The review shows **Item total**, **Delivery fee** and **Amount payable**. **Continue to payment** stays disabled in Phase 2.
4. In another tab, sign in as staff, open **Shipping**, and change the fee for 600001. Reload checkout: it lists the change and asks you to **Accept updated total**. Price and stock changes made in **Products** behave the same way.
5. Open **My Palace**, **Wishlist** (heart on any product), **Saved addresses** and **Orders** (an empty state until Phase 3). **Staff → Customers** lists link outcomes with masked mobile numbers.
6. Sign out. The bag shows empty and no account data remains in the header.

**Automated check.** With the API running and the settings above, run `node scripts/phase-2-api-check.mjs .env` from the repository root. It covers all link outcomes, repeat sign-in, address and wishlist isolation, guest-bag merge, unsupported and inactive PIN codes, and stale quotes after fee, price and stock changes. It temporarily changes the sample ring and the 600001 fee and restores them.

### Seed the local Palace demo database

Start the Palace API once to apply Flyway and bootstrap the local Admin. From the repository root, run:

```sh
docker compose --env-file .env -f infra/docker-compose.yml exec -T postgres \
  sh -c 'psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < scripts/seed-palace-demo.sql
```

The seed adds 50 vendors, 60 customers with addresses, 60 designs with 120 SKUs, 60 stock receipts, 150 orders, 100 shipments and invoices, 60 returns, and 50 refunds. It also populates collections, delivery PIN rules, wishlists, bags, checkout quotes, payments and event histories. Dates span several weeks, and open, completed, failed and cancelled workflows make the staff queues useful for review. Unpaid reservations can expire naturally while the API runs.

All records are synthetic. Demo customers use non-dialable numbers and reserved example email addresses. The script creates no credentials or sessions and makes no requests to the payment gateway or KuberanGold. Existing data is preserved. Running the same seed again skips the previously installed batch. Use only with the local Palace database.
