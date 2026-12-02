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

Set a development email and password in the ignored root `.env` using `PALACE_STAFF_EMAIL` and `PALACE_STAFF_PASSWORD` before starting the API. The password must be at least 14 characters and at most 72 UTF-8 bytes. Bootstrap creates the staff record if the email is new. Keep the same password for later sign-ins.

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
