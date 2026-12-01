# Deploy the Palace storefront on DigitalOcean

This guide deploys the Palace Next.js frontend at https://kuberangoldpalace.com on the existing Ubuntu Droplet at `64.227.139.158`. It uses a separate Linux service and Nginx site. The Palace API, database, authentication, and checkout remain outside this deployment. The customer and staff sign-in screens are placeholders.

## 1. Confirm DNS and prerequisites

Run these checks from the server or a terminal with DNS tools:

```bash
dig +short kuberangoldpalace.com A
dig +short kuberangoldpalace.com AAAA
```

The A result should be `64.227.139.158`. Publish an AAAA record only when the server is reachable over that IPv6 address. This setup covers the apex domain. Add `www` to DNS, Nginx, and the certificate together if you want that hostname later. Verify TCP 80 and 443 are allowed in the DigitalOcean firewall. Keep port 3001 private.

## 2. Clone and build the frontend

Run the commands in the server's root SSH terminal. Make sure your SSH session has GitHub read access to the Palace repository. Push the intended storefront revision before cloning.

```bash
getent passwd kuberangold-palace || useradd --system --no-create-home --home-dir /apps/kuberangold-palace --shell /usr/sbin/nologin kuberangold-palace
git clone https://github.com/hariharan-cxp/kuberangold-palace.git /apps/kuberangold-palace
chown -R kuberangold-palace:kuberangold-palace /apps/kuberangold-palace

cd /apps/kuberangold-palace/apps/web
test -f public/storefront-reference/home-sections.html
test -f public/storefront-reference/hero-slides.js

palace_node_path=/opt/node-v26.13.1-linux-x64/bin
test -x "$palace_node_path/node"
runuser -u kuberangold-palace -- env PATH="$palace_node_path:/usr/local/bin:/usr/bin:/bin" npm ci
runuser -u kuberangold-palace -- env PATH="$palace_node_path:/usr/local/bin:/usr/bin:/bin" PALACE_SITE_URL=https://kuberangoldpalace.com NODE_OPTIONS=--max-old-space-size=1024 npm run build
```

The Node path is the installation used by this Droplet. If deploying on another server, use its installed Node path in both the build commands and the service. Run a single frontend build at a time on this shared Droplet.

## 3. Start Palace with systemd

Save the following as `/etc/systemd/system/kuberangold-palace-web.service`.

```ini
[Unit]
Description=Kuberangold Palace storefront
After=network.target

[Service]
Type=simple
User=kuberangold-palace
Group=kuberangold-palace
WorkingDirectory=/apps/kuberangold-palace/apps/web
Environment=NODE_ENV=production
Environment=PALACE_SITE_URL=https://kuberangoldpalace.com
ExecStart=/opt/node-v26.13.1-linux-x64/bin/node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3001
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Check that port 3001 is free, then enable and verify the service.

```bash
ss -lnt '( sport = :3001 )'
systemctl daemon-reload
systemctl enable --now kuberangold-palace-web.service
systemctl is-active kuberangold-palace-web.service
curl -fsS -o /dev/null http://127.0.0.1:3001/
```

## 4. Configure Nginx and HTTPS

Save this as `/etc/nginx/sites-available/kuberangold-palace`. The exact hostname routes Palace alongside the existing Kuberangold and MyChits sites.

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
    }
}
```

Enable the site and validate Nginx before reloading.

```bash
ln -s /etc/nginx/sites-available/kuberangold-palace /etc/nginx/sites-enabled/kuberangold-palace
nginx -t && systemctl reload nginx
certbot --nginx --redirect -d kuberangoldpalace.com
nginx -t
systemctl is-active certbot.timer
```

If `certbot` is missing, install `python3-certbot-nginx` through apt first. The Nginx plugin uses port 80 for domain validation and configures the HTTPS listener and redirect.

## 5. Verify the deployment

```bash
curl -sSI http://kuberangoldpalace.com/
curl -fsS -o /dev/null https://kuberangoldpalace.com/
curl -fsS -o /dev/null https://kuberangoldpalace.com/storefront-reference/home-sections.html
curl -fsS -o /dev/null https://kuberangoldpalace.com/storefront-reference/hero-slides.js
curl -fsS -o /dev/null 'https://kuberangoldpalace.com/collections?q=Gold'
```

Expect the HTTP request to redirect to HTTPS. In a browser, open the homepage, wait for the hero to advance, and check the photo, caption, and collection link. If the homepage returns 502, check `systemctl status kuberangold-palace-web.service --no-pager` and `journalctl -u kuberangold-palace-web.service -n 50 --no-pager`.

For later updates, fetch and check out the intended revision with your GitHub-authenticated account, rerun the dependency install and build above, then restart `kuberangold-palace-web.service` and repeat the HTTPS checks.

