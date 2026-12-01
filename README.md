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

This scaffold establishes the project structure. See [the implementation plan](docs/implementation-plan.md) for the build sequence and integration boundaries.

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
- Customer entry point: http://127.0.0.1:3001/account/sign-in
- Staff entry point: http://127.0.0.1:3001/staff/sign-in
- API health: http://127.0.0.1:8081/actuator/health
- Palace PostgreSQL: 127.0.0.1:5434

The sign-in pages are entry points for the foundation. Palace authentication, commerce, and Kuberangold wallet integration come in later phases. The storefront uses one existing sample product photo to demonstrate the visual theme.
