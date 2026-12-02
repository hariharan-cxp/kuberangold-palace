# Deploy Kuberangold Palace on DigitalOcean (development server)

Updated **2026-12-02**. This guide runs the whole Palace app, not only the storefront, on the existing Ubuntu Droplet at `64.227.139.158`, next to Kuberangold. That covers the storefront, staff workspace, API, database, test payment gateway and KuberanGold Wallet. Kuberangold must already be installed by [its own deployment guide](../../kuberangold/docs/deployment-digitalocean.md); this guide reuses its Docker, Java 25 and Node 26 installs and talks to its API on the server.

This is a **development server**, set up exactly like a developer machine:

- sign-in OTP codes are shown on screen (`DEVELOPMENT_OTP_PREVIEW_ENABLED=true`)
- payments go through the **local test gateway**, never a real one
- synthetic delivery PIN codes are seeded
- customers link to Kuberangold and can pay or be refunded from the KuberanGold Wallet

Anyone who can open the site can sign in as any mobile number and "pay" with test cards. Use synthetic data only. The real payment gateway, SMS and production settings come later.

Run the numbered sections in order. Copy a command block, run it, and stop if a command fails. Nano steps open a file: paste the contents shown, save with **Ctrl+O**, **Enter**, and exit with **Ctrl+X**. Do not run file contents as shell commands. All commands run in the **server root SSH terminal** (`ssh root@64.227.139.158`).

| Order | Action |
|---|---|
| 1 | Read the addresses, ports and folders |
| 2 | Push both repositories, check DNS and memory |
| 3 | Update Kuberangold for Palace (wallet integration, shared secret) |
| 4 | Clone Palace and create its service user |
| 5 | Install Maven |
| 6 | Configure the Palace `.env` and start PostgreSQL |
| 7 | Build the Palace API |
| 8 | Build the Palace web app |
| 9 | Start both with systemd |
| 10 | Nginx and HTTPS for kuberangoldpalace.com |
| 11 | Open Palace and finish setup in Staff → Settings |
| 12 | Updating later |

## 1. Addresses, ports and folders

| Item | Value |
|---|---|
| Website | `https://kuberangoldpalace.com` |
| Staff sign-in | `https://kuberangoldpalace.com/staff/sign-in` |
| Repository | `git@github.com:hariharan-cxp/kuberangold-palace.git` |
| Server clone | `/apps/kuberangold-palace` |
| Service user | `kuberangold-palace` |
| Palace web (Next.js) | `127.0.0.1:3001` |
| Palace API (Spring Boot) | `127.0.0.1:8082` |
| Palace PostgreSQL (Docker) | `127.0.0.1:5434` |
| Kuberangold API, already running | `127.0.0.1:8080` |

Locally the Palace API uses port 8081. On this Droplet, port **8081 is Kuberangold's public Nginx listener**, so the Palace API uses **8082**. That is the only setting that differs from a local machine. Keep 3001, 8082 and 5434 closed in the DigitalOcean firewall: only Nginx (80 and 443) is public. The browser never calls the Palace API directly. The Next.js server calls it on 127.0.0.1.

## 2. Before you start

**Push both repositories.** The server pulls from GitHub, so commit and push Palace **and** Kuberangold first. Kuberangold's Palace wallet integration (migrations `V42`, `V43` and the `palace` package) must be on its pushed branch.

**Check DNS.** The A record must be `64.227.139.158`:

```bash
dig +short kuberangoldpalace.com A
```

**Check memory.** The Droplet has about 2 GB RAM and will run two databases, two Java APIs and two Next.js servers. Each Java API is capped at 256 MB heap below. Look at free memory and swap before building:

```bash
free -h
swapon --show
```

If `available` is under about 600 MB, add a 2 GB swap file before building. Without one, the Maven and Next.js builds can be killed:

```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

Always build one application at a time.

## 3. Update Kuberangold for Palace

Palace and Kuberangold share one service secret: Kuberangold's `KUBERANGOLD_PALACE_SERVICE_SECRET` must equal Palace's `PALACE_KUBERANGOLD_LOOKUP_SECRET`. Generate it once and keep it for both files:

```bash
openssl rand -hex 32
```

Copy the printed value. Do not commit it or paste it into chat or tickets.

Add it to Kuberangold's server environment:

```bash
nano /apps/kuberangold/.env
```

Add this line at the end, with your generated value:

```dotenv
KUBERANGOLD_PALACE_SERVICE_SECRET=<the generated secret>
```

Then pull and rebuild the Kuberangold API, following [section 14 of the Kuberangold guide](../../kuberangold/docs/deployment-digitalocean.md#14-update-backend-code-only): pull, stop both services, build, copy the JAR, start. On startup, Flyway applies `V42__palace_wallet_payments` and `V43__palace_wallet_refund_credits`. Check:

```bash
journalctl -u kuberangold-api -n 80 --no-pager | grep -E "Migrating|now at version|ERROR"
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://127.0.0.1:8080/api/v1/integrations/palace/wallet/balance -H 'Content-Type: application/json' -d '{}'
```

The second command must print `401`, which means no secret was sent. A `503` means the secret is missing from Kuberangold's `.env`.

The integration lives under `/api/v1/integrations/palace/`. Nginx exposes Kuberangold's `/api/` on port 8081, so these calls are reachable from outside but are refused without the secret. Palace calls them on `127.0.0.1:8080`.

## 4. Clone Palace and create its service user

If the storefront-only deployment from earlier exists, `/apps/kuberangold-palace` and the `kuberangold-palace` user are already there. In that case, skip the clone and run `git pull --ff-only` in the folder instead.

```bash
getent passwd kuberangold-palace || useradd --system --create-home --home-dir /var/lib/kuberangold-palace --shell /usr/sbin/nologin kuberangold-palace
mkdir -p /var/lib/kuberangold-palace && chown kuberangold-palace:kuberangold-palace /var/lib/kuberangold-palace
cd /apps
test -d kuberangold-palace || git clone git@github.com:hariharan-cxp/kuberangold-palace.git
cd /apps/kuberangold-palace && git pull --ff-only
mkdir -p deploy
git config --global --add safe.directory /apps/kuberangold-palace
chown -R kuberangold-palace:kuberangold-palace /apps/kuberangold-palace
```

`/var/lib/kuberangold-palace` holds the Maven and npm caches, so they stay out of the checkout. An older user created with home `/apps/kuberangold-palace` still works: the build commands below set the cache folders explicitly.

## 5. Install Maven

Palace builds with Maven and has no Maven wrapper. Java 25 is already installed for Kuberangold.

```bash
apt-get update
apt-get install -y maven
mvn -version
```

`mvn -version` must show Maven 3.8 or later (Ubuntu 24.04 ships 3.8.7). If it shows a Java other than 25, that's fine: the build commands set `JAVA_HOME` explicitly.

## 6. Configure the Palace `.env` and start PostgreSQL

The API and Docker read `/apps/kuberangold-palace/.env`. These are the same settings as a local development machine, apart from the API port.

```bash
nano /apps/kuberangold-palace/.env
```

```dotenv
PALACE_DB_USER=palace
PALACE_DB_PASSWORD=<choose a database password>
PALACE_DB_PORT=5434
PALACE_DB_URL=jdbc:postgresql://127.0.0.1:5434/palace
# 8081 is Kuberangold's Nginx listener on this Droplet.
PALACE_API_PORT=8082

# First Admin, created at API start if the email is new. Password: 14+ characters.
PALACE_STAFF_EMAIL=staff@palace.test
PALACE_STAFF_PASSWORD=<choose the first staff password>

# Development OTP: codes are shown on screen and printed in the API log. Never for real users.
PALACE_CUSTOMER_CONSOLE_OTP_ENABLED=true
DEVELOPMENT_OTP_PREVIEW_ENABLED=true

# Kuberangold customer linking and KuberanGold Wallet payments and refunds.
PALACE_KUBERANGOLD_LOOKUP_MODE=http
PALACE_KUBERANGOLD_LOOKUP_URL=http://127.0.0.1:8080/api/v1/integrations/palace/customer-lookup
PALACE_KUBERANGOLD_LOOKUP_SECRET=<the same secret as KUBERANGOLD_PALACE_SERVICE_SECRET>
PALACE_WALLET_PAYMENTS_ENABLED=true
PALACE_KUBERANGOLD_WALLET_URL=http://127.0.0.1:8080/api/v1/integrations/palace/wallet

# Synthetic delivery PIN codes when none exist.
PALACE_SYNTHETIC_DELIVERY_PINS_ENABLED=true

# Local test payment gateway (UPI, card, net banking) and test refunds. Blank secret = random per API start.
PALACE_TEST_GATEWAY_ENABLED=true
PALACE_TEST_GATEWAY_SECRET=
```

Choose your own database and staff passwords. Do not commit `.env`. The staff email is a sign-in name, not a working mailbox. Set the permissions:

```bash
chown kuberangold-palace:kuberangold-palace /apps/kuberangold-palace/.env
chmod 600 /apps/kuberangold-palace/.env
```

Start PostgreSQL. The Docker Compose project is `kuberangold-palace`, separate from Kuberangold's database:

```bash
docker compose --env-file /apps/kuberangold-palace/.env -f /apps/kuberangold-palace/infra/docker-compose.yml up -d --wait --wait-timeout 120 postgres
docker compose --env-file /apps/kuberangold-palace/.env -f /apps/kuberangold-palace/infra/docker-compose.yml ps
```

Continue only when it shows **healthy**. If it fails, run `docker logs --tail 50 kuberangold-palace-postgres-1`. The database listens only on loopback port 5434, and `infra/init` creates the `palace` schema on first start.

## 7. Build the Palace API

Stop the Palace web service if it is running, so the build has the memory to itself:

```bash
systemctl stop kuberangold-palace-web 2>/dev/null; systemctl stop kuberangold-palace-api 2>/dev/null
cd /apps/kuberangold-palace/apps/api
runuser -u kuberangold-palace -- env HOME=/var/lib/kuberangold-palace JAVA_HOME=/usr/lib/jvm/temurin-25-jdk-amd64 MAVEN_OPTS=-Xmx512m mvn -q -DskipTests -Dmaven.repo.local=/var/lib/kuberangold-palace/m2 package
```

Only after it finishes without errors, copy the JAR:

```bash
cp /apps/kuberangold-palace/apps/api/target/palace-api-*.jar /apps/kuberangold-palace/deploy/palace-api.jar
chown kuberangold-palace:kuberangold-palace /apps/kuberangold-palace/deploy/palace-api.jar
```

If `cp` matches more than one file, use the one without `-plain` in its name. There is no separate staff bootstrap step: the API creates the Admin from `PALACE_STAFF_EMAIL` and `PALACE_STAFF_PASSWORD` on its first start.

## 8. Build the Palace web app

The web app has no `.env` of its own. Its settings are passed in the build command here and in the systemd service in section 9.

```bash
cd /apps/kuberangold-palace/apps/web
palace_node_path=/opt/node-v26.13.1-linux-x64/bin
runuser -u kuberangold-palace -- env HOME=/var/lib/kuberangold-palace npm_config_cache=/var/lib/kuberangold-palace/npm PATH="$palace_node_path:/usr/local/bin:/usr/bin:/bin" npm ci
runuser -u kuberangold-palace -- env HOME=/var/lib/kuberangold-palace PATH="$palace_node_path:/usr/local/bin:/usr/bin:/bin" PALACE_SITE_URL=https://kuberangoldpalace.com PALACE_API_URL=http://127.0.0.1:8082 NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=1024 npm run build
```

Continue only after `Compiled successfully` and the route list appear.

## 9. Start both with systemd

The API service:

```bash
nano /etc/systemd/system/kuberangold-palace-api.service
```

```ini
[Unit]
Description=Kuberangold Palace API
After=network-online.target docker.service kuberangold-api.service
Wants=network-online.target kuberangold-api.service
Requires=docker.service

[Service]
User=kuberangold-palace
WorkingDirectory=/apps/kuberangold-palace/apps/api
EnvironmentFile=/apps/kuberangold-palace/.env
ExecStart=/usr/lib/jvm/temurin-25-jdk-amd64/bin/java -Xms64m -Xmx256m -jar /apps/kuberangold-palace/deploy/palace-api.jar --server.address=127.0.0.1
Restart=on-failure
RestartSec=10
SuccessExitStatus=143

[Install]
WantedBy=multi-user.target
```

The web service. This replaces the storefront-only service from the earlier guide:

```bash
nano /etc/systemd/system/kuberangold-palace-web.service
```

```ini
[Unit]
Description=Kuberangold Palace web
After=network-online.target kuberangold-palace-api.service
Wants=network-online.target kuberangold-palace-api.service

[Service]
User=kuberangold-palace
WorkingDirectory=/apps/kuberangold-palace/apps/web
Environment=NODE_ENV=production
Environment=PALACE_SITE_URL=https://kuberangoldpalace.com
Environment=PALACE_API_URL=http://127.0.0.1:8082
Environment=NEXT_TELEMETRY_DISABLED=1
ExecStart=/opt/node-v26.13.1-linux-x64/bin/node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3001
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Start them and check health:

```bash
systemctl daemon-reload
systemctl enable --now kuberangold-palace-api.service
curl --fail --silent --retry 30 --retry-all-errors --retry-delay 2 http://127.0.0.1:8082/actuator/health; echo
journalctl -u kuberangold-palace-api -n 80 --no-pager | grep -E "now at version|Migrating|ERROR|APPLICATION FAILED"
systemctl enable --now kuberangold-palace-web.service
systemctl restart kuberangold-palace-web.service
curl -fsS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3001/
```

Health must report `UP`, and the log must show the schema reaching **v21**. If the API fails at start-up with a message about the wallet secret, the secret in section 6 is missing or shorter than 32 characters.

Production mode serves secure (HTTPS-only) sign-in cookies, which is why section 10's HTTPS is required. Over plain `http://` the sign-in cookies are not kept.

## 10. Nginx and HTTPS for kuberangoldpalace.com

If the storefront-only guide was already followed, the `kuberangold-palace` Nginx site and its certificate exist and already proxy to port 3001. Nothing changes there: check it and continue to section 11.

```bash
grep -n "proxy_pass\|server_name\|listen" /etc/nginx/sites-available/kuberangold-palace
```

Otherwise, create it:

```bash
nano /etc/nginx/sites-available/kuberangold-palace
```

```nginx
server {
    listen 80;
    server_name kuberangoldpalace.com;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_buffering off;
        proxy_read_timeout 120s;
    }
}
```

```bash
ln -sf /etc/nginx/sites-available/kuberangold-palace /etc/nginx/sites-enabled/kuberangold-palace
nginx -t && systemctl reload nginx
certbot --nginx --redirect -d kuberangoldpalace.com
systemctl is-active certbot.timer
```

There is no `/api/` location: the Palace API stays private on 127.0.0.1:8082.

## 11. Open Palace and finish setup

| Page | Address |
|---|---|
| Storefront | `https://kuberangoldpalace.com` |
| Customer sign-in | `https://kuberangoldpalace.com/account/sign-in` |
| Staff sign-in | `https://kuberangoldpalace.com/staff/sign-in` |

Sign in to staff with `PALACE_STAFF_EMAIL` and `PALACE_STAFF_PASSWORD`. A new server database starts **empty**: no products, no settings. The local sample ring and test orders are not copied. As Admin:

1. **Staff → Products:** create and publish at least one product with a SKU and price, then add stock in **Staff → Vendors** and **Staff → Stock receipts** (or a Stock adjustment).
2. **Staff → Settings:** fill in the **seller details for invoices**, which dispatch needs, and, to test Manual payment, the bank and UPI details. Use obviously fake values on this server.
3. **Staff → Shipping:** the synthetic PIN codes are already there. Check that the PIN codes you'll test with are active.
4. **Staff → Team:** add test staff with roles (Accounts, Store / fulfilment, Customer support) to try the permissions.

Customers sign in with any 10-digit mobile number. The code appears in a toast on screen and in the log (`journalctl -u kuberangold-palace-api -f`). Test cards on the test gateway: `4111 1111 1111 1111` and `5555 5555 5555 4444` are approved, `4000 0000 0000 0002` is declined.

**KuberanGold Wallet on the server.** A Palace customer is linked when their mobile number matches a Kuberangold customer on the same Droplet. Wallet payment needs that Kuberangold customer to be active, with verified KYC and wallet funds, all set up in Kuberangold's own admin, using synthetic customers only. Refunds of wallet-paid orders go back to the same wallet.

Quick check from the server that both apps talk to each other. It must print `MATCH` or `NO_MATCH`, not an error:

```bash
set -a; . /apps/kuberangold-palace/.env; set +a
curl -s -X POST http://127.0.0.1:8080/api/v1/integrations/palace/customer-lookup -H "Authorization: Bearer $PALACE_KUBERANGOLD_LOOKUP_SECRET" -H 'Content-Type: application/json' -d '{"mobile":"9000000000"}' | grep -o '"result":"[A-Z_]*"'
```

## 12. Updating later

Commit and push first. Then, on the server, build one application at a time.

```bash
cd /apps/kuberangold-palace
git pull --ff-only
chown -R kuberangold-palace:kuberangold-palace /apps/kuberangold-palace
```

**API changed** (anything under `apps/api`): rerun section 7 (it stops both services), then:

```bash
systemctl start kuberangold-palace-api
curl --fail --silent --retry 30 --retry-all-errors --retry-delay 2 http://127.0.0.1:8082/actuator/health; echo
systemctl start kuberangold-palace-web
```

**Web changed** (anything under `apps/web`): stop the web service, rerun both commands in section 8, then `systemctl start kuberangold-palace-web`.

**Both changed:** do the API first, then the web.

Flyway applies new migrations when the API starts. Never edit or delete migrations that have already run. API restarts sign everyone out. If Kuberangold's Palace integration changes, update Kuberangold first (section 3).

**`.env` changed:** `systemctl restart kuberangold-palace-api`. No rebuild is needed.

**Troubleshooting**

| Symptom | Check |
|---|---|
| 502 on the site | `systemctl status kuberangold-palace-web --no-pager`, `journalctl -u kuberangold-palace-web -n 50 --no-pager` |
| Pages load but sign-in or data fails | `journalctl -u kuberangold-palace-api -n 100 --no-pager`; `curl http://127.0.0.1:8082/actuator/health` |
| Sign-in doesn't stick | You opened `http://` instead of `https://`. Production cookies need HTTPS |
| Wallet shows unavailable | The Kuberangold customer isn't active with verified KYC, or the secrets differ; check the Kuberangold API is running on 8080 |
| Build killed | Memory: stop both Palace services, check `free -h`, add swap (section 2) |
| Database | `docker compose --env-file /apps/kuberangold-palace/.env -f /apps/kuberangold-palace/infra/docker-compose.yml ps` |

**Before any real customer uses Palace**, turn off `DEVELOPMENT_OTP_PREVIEW_ENABLED`, `PALACE_CUSTOMER_CONSOLE_OTP_ENABLED`, `PALACE_TEST_GATEWAY_ENABLED` and `PALACE_SYNTHETIC_DELIVERY_PINS_ENABLED`, and connect real SMS and a real gateway. That is Phase 5 launch work, not part of this development server.
