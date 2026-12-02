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

Open **Staff sign-in**, choose **Products**, and create a draft with a name, category, and sample specifications. Add the photo `/images/samples/gold-band.jpg` with descriptive alt text and create two distinct SKUs with different fixed prices and stock. Save the draft, use **Preview saved product**, then change the status to Published and add a reason. Use **Collections** to group and order published products. Customer accounts, the bag, shipping and payments are scheduled in later phases.

### Local customer OTP preview

Set `PALACE_CUSTOMER_CONSOLE_OTP_ENABLED=true` in the Palace root `.env` to enable development mobile sign-in. Set `DEVELOPMENT_OTP_PREVIEW_ENABLED=true` to show a copyable code toast on `/account/sign-in`. With the preview flag off, the development code appears in the API console. Restart the Palace API after changing these settings.

Both switches default to false. The production profile rejects this delivery path even when the flags are true. Development challenges last five minutes, are single-use, and are replaced after a successful resend. Restarting the API invalidates outstanding development codes. Local sign-in creates only a Palace profile. Customer matching and live SMS remain pending.
