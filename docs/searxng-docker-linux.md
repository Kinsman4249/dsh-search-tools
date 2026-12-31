# SearXNG Linux Docker deployment and usage guide

> Audience: self-host SearXNG on Linux and connect it to `dsh-search-tools` / DeepSeek Harness `web_search` and `web_research`.
>
> This guide follows the current official SearXNG container template (`container/docker-compose.yml` in the `searxng/searxng` repository); configuration checked on **2026-10-23**. Official docs version: `2026.10.19+81371861f`.
>
> Note: the development machine used to write this guide did not have Docker installed, so the container commands were not actually started locally; every command, field, and port was checked against the official docs and template, and each step gives an executable acceptance check. Before going live, run through it on a test machine or test directory, then migrate to the production directory.

## 1. First, understand what you are deploying

SearXNG is a meta-search engine: it forwards queries to upstream engines such as Google, Bing, DuckDuckGo, and Wikipedia, then aggregates the results. It is not a search index, and it is not an "anonymous proxy"; upstream engines still see the egress IP of the SearXNG server.

The deployment structure in this guide is:

```text
Browser / DSH
     |  http://127.0.0.1:8080  or  https://search.example.com
     v
+-----------------------------------------+
| Docker Compose project searxng          |
|                                         |
|  searxng-core    SearXNG app :8080      |
|  searxng-valkey  Valkey   :6379 (internal) |
|                                         |
|  core-config/settings.yml               |
|  core-data (favicon etc. cache)         |
|  valkey-data (rate-limit state)         |
+-----------------------------------------+
```

Key points:

- **Expose `8080` only to the local machine or a reverse proxy**; do not expose `8080` directly to the public internet.
- **Valkey publishes no port externally**; it is used only by the SearXNG limiter.
- `core-config/settings.yml` is the configuration center; the official container auto-generates it from a template on first start, but this guide creates it explicitly so `secret_key` and the JSON API can be fixed.
- **The JSON API must be explicitly enabled**, otherwise `format=json` returns 403. DSH `format=auto` can fall back to HTML, but JSON is more stable, so enabling it is recommended.
- The current official template uses **Valkey**, not the Redis from older guides. The old `searxng-docker` repository still runs, but the official docs provide a migration path to the new template; do not copy old guides for new deployments.

Official references:

- [SearXNG container installation](https://docs.searxng.org/admin/installation-docker.html)
- [Official compose template](https://github.com/searxng/searxng/blob/master/container/docker-compose.yml)
- [Official `.env.example`](https://github.com/searxng/searxng/blob/master/container/.env.example)

## 2. Prerequisites

### 2.1 System and resources

Recommended:

| Item | Minimum | Recommended |
|---|---:|---:|
| Linux | x86_64/arm64 capable of running Docker | Debian 12/13, Ubuntu 22.04/24.04 |
| CPU | 1 core | 2 cores |
| Memory | 512 MB | 1-2 GB |
| Disk | 1 GB free | 5 GB or more |
| Network | Can reach upstream search engines | Stable outbound DNS/proxy |

SearXNG itself is light; the real resource consumers are concurrent searches, image proxying, and Valkey rate-limit state. 2 GB of memory and 2 CPU cores are enough for an individual or small team.

### 2.2 Install Docker Engine and the Compose plugin

The examples below use **Debian / Ubuntu**. For Fedora / RHEL / Arch, use Docker's official repository for that distribution; do not substitute the outdated distribution `docker.io` package.

```bash
# 1) Base tools
sudo apt-get update
sudo apt-get install -y ca-certificates curl jq openssl

# 2) Docker official GPG key
sudo install -m 0755 -d /etc/apt/keyrings
. /etc/os-release
curl -fsSL "https://download.docker.com/linux/${ID}/gpg" \
  | sudo tee /etc/apt/keyrings/docker.asc >/dev/null
sudo chmod a+r /etc/apt/keyrings/docker.asc

# 3) Docker official apt repository
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/${ID} ${VERSION_CODENAME} stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null

# 4) Install Engine + Compose plugin
sudo apt-get update
sudo apt-get install -y \
  docker-ce docker-ce-cli containerd.io \
  docker-buildx-plugin docker-compose-plugin

# 5) Start at boot
sudo systemctl enable --now docker

# 6) Let the current user use docker directly
sudo usermod -aG docker "$USER"
```

After `usermod`, **log in again**, or run `newgrp docker` in the current shell. Then verify:

```bash
docker version
docker compose version
docker run --rm hello-world
```

If `docker compose version` is not found, only the old `docker-compose` is installed; install `docker-compose-plugin`. This guide uses `docker compose` (with a space) throughout, not `docker-compose`.

Official installation docs: <https://docs.docker.com/engine/install/>

### 2.3 Firewall

If you use it only on a single local machine, **do not** open 8080:

```bash
# Allow SSH only; local access to 127.0.0.1:8080 does not need a firewall port
sudo ufw allow 22/tcp
sudo ufw enable
```

If you want to serve HTTPS through Nginx:

```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
```

Do not run `ufw allow 8080` to expose the bare SearXNG port.

## 3. Directory and official Compose template

Recommended location: `/opt/searxng`:

```bash
sudo mkdir -p /opt/searxng/core-config
sudo chown -R "$USER":"$USER" /opt/searxng
cd /opt/searxng

# Current official template: core + valkey
curl -fsSLO https://raw.githubusercontent.com/searxng/searxng/master/container/docker-compose.yml
curl -fsSLO https://raw.githubusercontent.com/searxng/searxng/master/container/.env.example

cp -n .env.example .env
chmod 600 .env
```

The directory should look like:

```text
/opt/searxng/
+-- docker-compose.yml
+-- .env
+-- core-config/
    +-- settings.yml      # created in the next step
```

Inspect the template contents and Compose resolution:

```bash
sed -n '1,160p' docker-compose.yml
docker compose config
```

Core content of the official template (do not hand-edit image names unless you clearly know what you are doing):

```yaml
name: searxng

services:
  core:
    container_name: searxng-core
    image: docker.io/searxng/searxng:${SEARXNG_VERSION:-latest}
    restart: always
    ports:
      - ${SEARXNG_HOST:+${SEARXNG_HOST}:}${SEARXNG_PORT:-8080}:${SEARXNG_PORT:-8080}
    env_file: ./.env
    volumes:
      - ./core-config/:/etc/searxng/:Z
      - core-data:/var/cache/searxng/

  valkey:
    container_name: searxng-valkey
    image: docker.io/valkey/valkey:9-alpine
    command: valkey-server --save 300 1 --save 60 1000 --loglevel warning
    restart: always
    volumes:
      - valkey-data:/data/

volumes:
  core-data:
  valkey-data:
```

Keep only necessary entries in `.env`; bind to localhost first:

```dotenv
# For the first deployment you can use latest; after verification, pin a version tag
SEARXNG_VERSION=latest

# Listen on localhost only; access via Nginx / SSH tunnel / VPN
SEARXNG_HOST=127.0.0.1
SEARXNG_PORT=8080
```

> **Why bind `127.0.0.1`?** SearXNG has no account system of its own; exposing the bare port to the public internet hands the search service to everyone. For remote access, use Nginx + TLS + Basic Auth, or expose only an SSH tunnel/VPN.

## 4. Write `settings.yml`

### 4.1 Generate a random `secret_key`

```bash
cd /opt/searxng
umask 077
SECRET=$(openssl rand -hex 32)
printf '%s\n' "$SECRET"
```

Do not commit `secret_key` to Git, send it in chat, or write it into a public issue. Replace `PASTE_RANDOM_SECRET_HERE` in the configuration below with the generated 64-character hex string.

### 4.2 Minimal config for local/intranet use

Create `core-config/settings.yml`:

```yaml
use_default_settings: true

general:
  instance_name: "dsh-searxng"

server:
  # Local access; after adding a reverse proxy, change to https://search.example.com/
  base_url: "http://127.0.0.1:8080/"
  secret_key: "PASTE_RANDOM_SECRET_HERE"

  # Keep limiter off for a private instance; enable for public/multi-user use, see 4.4
  limiter: false
  public_instance: false

  # Optional: proxy images through SearXNG so the browser does not connect to third-party image sites
  image_proxy: true

search:
  safe_search: 0
  default_lang: "zh-CN"
  formats:
    - html
    - json
```

Field-by-field explanation:

| Field | Purpose | Value in this guide |
|---|---|---|
| `use_default_settings` | Incrementally override the image's built-in defaults | `true`, required |
| `general.instance_name` | Page title / instance name | Adjustable |
| `server.base_url` | Base address for generated links, CSRF, and static assets | Must match the access address |
| `server.secret_key` | Encryption key for sessions/CSRF etc. | Must be random, never the template value |
| `server.limiter` | Request rate limiting / bot protection | Private `false`; public `true` |
| `server.public_instance` | Public-instance features (link token, image proxy, etc.) | Private `false` |
| `server.image_proxy` | Image proxy | Optional; increases memory |
| `search.safe_search` | 0 off / 1 moderate / 2 strict | `0` or as needed |
| `search.default_lang` | Default language | `zh-CN` or empty |
| `search.formats` | Allowed response formats | Must include `json` |

> **JSON is the key point.** By default `search.formats` may contain only `html`, in which case `format=json` returns 403. With `json` added, DSH can reliably get structured results.

### 4.3 Permissions and config validation

```bash
chmod 640 core-config/settings.yml
docker compose config >/dev/null && echo "compose config valid"
```

The SearXNG container entry script checks the config directory on first start; if the owner is not `searxng:searxng`, it tries to fix it as root or prints a warning. When you see an ownership warning, see section 8.6 first; do not just run `chmod 777`.

### 4.4 Config differences for public/multi-user use

If you want others to use it over HTTPS, do at least three things:

1. Add TLS with Nginx / Caddy;
2. Add Basic Auth or put it behind a VPN;
3. Enable the limiter and confirm Valkey is available.

Change `settings.yml` to:

```yaml
server:
  base_url: "https://search.example.com/"
  secret_key: "PASTE_RANDOM_SECRET_HERE"
  limiter: true
  public_instance: false   # keep false with login protection; consider true only when fully public
  image_proxy: true

valkey:
  url: valkey://valkey:6379/0
```

Notes:

- `limiter: true` needs Valkey; the official compose already includes a `valkey` service whose hostname is `valkey`.
- `public_instance: true` applies only to a truly public instance with no login; it enables public-instance features. Do not enable it for a private instance just to "look more complete".
- If the limiter also blocks your DSH requests, see 8.2 first; do not simply turn off the limiter on a public instance.
- After changing `base_url`, you must restart `core`; otherwise page links, CSRF, and static assets may break.

## 5. Start and verify

### 5.1 Start

```bash
cd /opt/searxng
docker compose up -d
docker compose ps
```

Normally `searxng-core` and `searxng-valkey` should show `Up`; the `core` port mapping looks like:

```text
127.0.0.1:8080->8080/tcp
```

View logs:

```bash
docker compose logs -f core
```

The first start prints the version and config path, and may note that `settings.yml` was generated from the template. If you already created the file, it will not be overwritten. `Ctrl-C` exits the logs only; it does not stop the container.

### 5.2 Check the home page

```bash
curl -fsS -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:8080/
```

`HTTP 200` means the home page is reachable.

### 5.3 Check the JSON API

```bash
curl -fsS --get 'http://127.0.0.1:8080/search' \
  --data-urlencode 'q=DeepSeek Harness' \
  --data-urlencode 'format=json' \
  --data-urlencode 'language=zh-CN' \
  | jq '{results: (.results | length), first: .results[0].url, unresponsive: .unresponsive_engines}'
```

Expected output is similar to:

```json
{
  "results": 10,
  "first": "https://example.com/...",
  "unresponsive": []
}
```

If it returns 403, check first:

1. Whether `search.formats` in `settings.yml` includes `json`;
2. Whether `core` was restarted after the change;
3. Whether the limiter blocked it (see logs and 8.2 first).

If it returns 200 but `results` is empty, deployment has not necessarily failed. Look at `unresponsive_engines`: an upstream engine may be rate-limited/CAPTCHA'd. Try another engine or query:

```bash
curl -fsS --get 'http://127.0.0.1:8080/search' \
  --data-urlencode 'q=linux docker' \
  --data-urlencode 'format=json' \
  --data-urlencode 'engines=bing' \
  | jq '{results: (.results | length), unresponsive: .unresponsive_engines}'
```

> DSH `Search notes` preserves `unresponsive_engines`. When you see 0 results, check the notes first; do not immediately conclude "SearXNG is broken".

### 5.4 Check POST

SearXNG supports both GET and POST. DSH defaults to GET, but long queries can use POST:

```bash
curl -fsS -X POST 'http://127.0.0.1:8080/search' \
  --data-urlencode 'q=Docker Compose healthcheck' \
  --data-urlencode 'format=json' \
  | jq '.results | length'
```

### 5.5 Common API parameters

| Parameter | Example | Description |
|---|---|---|
| `q` | `q=DeepSeek` | Query terms |
| `format` | `format=json` | `html` / `json` / `csv` / `rss`; must be enabled in `search.formats` |
| `language` | `language=zh-CN` | Language filter |
| `categories` | `categories=general` | Categories, comma-separated for multiple |
| `engines` | `engines=bing,wikipedia` | Specific engines; names must exactly match those enabled on the instance |
| `pageno` | `pageno=2` | Page number |
| `time_range` | `time_range=year` | `day` / `week` / `month` / `year` |
| `safesearch` | `safesearch=1` | 0/1/2 |

> A misspelled engine name usually does not raise an error; it is silently ignored or returns 0 results. Confirm the engines the instance supports in the browser before putting them in DSH config.

## 6. Reverse proxy, TLS, and Basic Auth

Skip this section if you use it only on one local machine. For public/LAN domain access, Nginx + Let's Encrypt + Basic Auth is recommended.

### 6.1 Install Nginx and htpasswd

```bash
sudo apt-get install -y nginx apache2-utils certbot python3-certbot-nginx
sudo htpasswd -c /etc/nginx/.htpasswd dsh
```

`htpasswd` prompts for a password. This username/password is the Basic credential in the DSH Search adapter; do not reuse a system password.

### 6.2 Configure the HTTP site first

Create `/etc/nginx/sites-available/searxng.conf`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name search.example.com;

    location / {
        # Put auth only inside location / so certbot's HTTP-01 challenge is not blocked with 401
        auth_basic "SearXNG";
        auth_basic_user_file /etc/nginx/.htpasswd;

        proxy_pass http://127.0.0.1:8080;

        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header Connection $http_connection;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_read_timeout 60s;
        client_max_body_size 2m;
    }
}
```

Enable and check:

```bash
sudo ln -s /etc/nginx/sites-available/searxng.conf /etc/nginx/sites-enabled/searxng.conf
sudo nginx -t
sudo systemctl reload nginx
```

Visiting `http://search.example.com` should now prompt for Basic Auth; after authentication you should see SearXNG.

### 6.3 Obtain a certificate and switch to HTTPS

```bash
sudo certbot --nginx -d search.example.com
```

Certbot automatically modifies the Nginx config, adds 443, and adds an HTTP->HTTPS redirect. Then:

1. Change `server.base_url` in `core-config/settings.yml` to:

   ```yaml
   base_url: "https://search.example.com/"
   ```

2. Restart:

   ```bash
   cd /opt/searxng
   docker compose restart core
   ```

3. Verify:

   ```bash
   curl -fsS -u 'dsh:your-password' \
     'https://search.example.com/search?q=test&format=json' \
     | jq '.results | length'
   ```

### 6.4 Why add `X-Real-IP` / `X-Forwarded-For`

The SearXNG limiter and logs need the real client IP. The reverse proxy must pass these two headers; otherwise all requests appear to come from Nginx, and rate limiting may either misfire or stop working.

### 6.5 If you only want intranet access

Two simpler options when you do not want to configure a domain and certificate:

- **SSH tunnel**: run `ssh -L 8080:127.0.0.1:8080 user@server` on the client, then visit local `http://127.0.0.1:8080`;
- **Tailscale / WireGuard**: bind `127.0.0.1` or the VPN address only inside the VPN; do not open 8080 to the public internet.

Neither option requires exposing the bare SearXNG port to the public internet.

### 6.6 Extra notes for public instances

If you really want to run a public SearXNG with no login:

- `server.limiter: true`;
- `valkey.url` must be configured;
- `server.public_instance: true`;
- Be prepared for abuse, copyright issues, and upstream engine bans;
- Do not enable unnecessary image proxying/large page counts, to avoid saturating memory and bandwidth;
- Check `docker compose logs` and Valkey state regularly.

## 7. Connect DSH / dsh-search-tools

### 7.1 Configure in the settings page

1. Open DSH **Settings -> Search Tools -> Search**.
2. Choose `SearXNG` as the backend.
3. Add an instance:
   - Local: `http://127.0.0.1:8080`
   - Reverse proxy: `https://search.example.com`
   - Do not include `/search`, a query, or a username/password in the URL.
4. Authentication:
   - No Nginx Auth: `none`;
   - Nginx Basic: choose `basic` and save `dsh:password`;
   - Bearer gateway in front: choose `bearer`.
5. Format: `auto` is recommended (JSON first, HTML fallback), or force `json`.
6. Click **Test** and confirm structured sources are returned; then **Save and apply**.
7. To route built-in `web_search` through it, enable **Take over built-in search** on **Overview**; if you only use `web_research`, takeover is optional.

The corresponding config looks roughly like this (the YAML written by the settings page is authoritative):

```yaml
search:
  adapter: searxng
  adapters:
    searxng:
      instances:
        - url: https://search.example.com
          enabled: true
          label: home
      auth:
        type: basic
      format: auto
      requestTimeoutMs: 12000
      deadlineMs: 45000
```

### 7.2 Common field recommendations

| Field | Recommendation | Reason |
|---|---|---|
| `instances` | 1 primary instance, add a backup if needed | Multiple instances allow failover |
| `auth.type` | `basic` for reverse-proxy Basic | DSH sends `Authorization: Basic` |
| `format` | `auto` | Falls back to HTML when JSON is unavailable |
| `engines` | Leave empty first | Uses the instance's default engines; avoids misspelled names |
| `categories` | `general` | General web search |
| `language` | `zh-CN` or `all` | Per usage habit |
| `safesearch` | `1` | Moderate safe search |
| `requestTimeoutMs` | `12000` | Per request |
| `deadlineMs` | `45000` | Whole-search budget; must not be smaller than the single-request timeout |
| `retries` | `1` | Retries only retryable errors |
| `cacheTtlMs` | As needed | Search result cache |

### 7.3 Verify with a model tool

In a DSH session, ask the model to run a search, for example:

```text
Use web_search to search for "SearXNG Docker official docs" and give me 3 sources.
```

If you use `web_research`, it runs search and fetch together; the fetch backend is chosen on the Fetch tab and is separate from SearXNG. SearXNG handles search only, not page body fetching.

### 7.4 Verify the same instance with a CLI

`searxng-use-cli` or a custom script can test it like this:

```bash
export SEARXNG_INSTANCE='https://search.example.com'
export SEARXNG_BASIC_AUTH='dsh:your-password'
python3 /path/to/searxng-use-cli/scripts/search.py -q 'SearXNG Docker' --format brief
```

If DSH can search but the CLI cannot, first compare `base_url`, auth headers, proxy, and instance URL for consistency.

## 8. Day-to-day operations

### 8.1 Check status and logs

```bash
cd /opt/searxng
docker compose ps
docker compose logs --tail=100 core
docker compose logs --tail=100 valkey
```

Live logs:

```bash
docker compose logs -f core
```

### 8.2 Update

Back up first (see 8.4), then update:

```bash
cd /opt/searxng
docker compose pull
docker compose up -d
docker compose ps
```

The official update flow is `down` -> `pull` -> `up -d`; for a single-machine personal instance, direct `pull` + `up -d` usually also works, but if you changed the template or `.env`, use the official flow and `down` first to avoid stale containers.

Do not use `latest` long-term in production. After verifying a version, change `.env` to a pinned tag:

```dotenv
SEARXNG_VERSION=2026.10.19-81371861f
```

Available tags depend on Docker Hub / GHCR; read release notes before upgrading.

### 8.3 Pin images and roll back

- Pin `SEARXNG_VERSION` in `.env`;
- Record the current tag before upgrading;
- On problems, change the tag back to the old value and run `docker compose up -d`;
- Do not delete the `core-config` config directory together with the image.

### 8.4 Backup

Must back up:

- `docker-compose.yml`
- `.env`
- `core-config/` (especially `settings.yml`)

```bash
sudo mkdir -p /var/backups/searxng
cd /opt/searxng
tar czf "/var/backups/searxng/searxng-$(date +%F-%H%M).tgz" \
  docker-compose.yml .env core-config
```

`core-data` and `valkey-data` are named volumes and usually not critical data; for a full backup:

```bash
docker run --rm \
  -v searxng_core-data:/data \
  -v /var/backups/searxng:/backup \
  alpine tar czf "/backup/core-data-$(date +%F).tgz" -C /data .
```

Volume names may vary with the Compose project name; confirm first with `docker volume ls`.

To restore, run `docker compose down` first (do not add `-v`), unpack the config back to `/opt/searxng`, then run `docker compose up -d`.

### 8.5 Migrate from the old `searxng-docker`

The old repository usually looks like:

```text
searxng-docker/
+-- searxng/settings.yml
+-- Caddyfile
+-- docker-compose.yml
+-- .env
```

Official migration steps:

1. Create a new official-template environment outside the old directory;
2. Get the new environment running first;
3. Stop the old environment;
4. Move `searxng-docker/searxng/*` into the new environment's `core-config/`;
5. If the limiter was enabled, change the Valkey hostname to `valkey` or `searxng-valkey`;
6. Copy variables from the old `.env` into the new `.env`;
7. Delete the old directory after verification.

Reference: <https://docs.searxng.org/admin/installation-docker.html#migrate-from-searxng-docker>

### 8.6 Uninstall

Keep data:

```bash
cd /opt/searxng
docker compose down
```

Delete volumes too (**irrecoverable**):

```bash
docker compose down -v
```

Delete directory and images:

```bash
cd /
sudo rm -rf /opt/searxng
docker image rm docker.io/searxng/searxng:latest
docker image rm docker.io/valkey/valkey:9-alpine
```

Before running `rm -rf`, confirm the path is `/opt/searxng`; never run it on a variable or an empty path.

## 9. Troubleshooting

### 9.1 `format=json` returns 403

**Cause**: `search.formats` does not enable `json`, or the limiter blocks it.

**Fix**:

```bash
grep -A6 'formats:' core-config/settings.yml
docker compose restart core
docker compose logs --tail=50 core
```

If the config is correct but it still returns 403, check limiter logs and reverse-proxy auth headers.

### 9.2 `429 Too Many Requests`

**Cause**: the limiter triggered; common when the proxy does not pass the real IP, when there are many requests in a short time, or when a public instance is hammered.

**Fix**:

- Private instance: confirm `server.limiter: false`;
- Public instance: keep the limiter and check whether Nginx passes `X-Real-IP` / `X-Forwarded-For`;
- Do not "turn off the limiter" to solve public abuse;
- On the DSH side, reduce concurrency and add retry/backoff.

### 9.3 Nginx 502 Bad Gateway

```bash
curl -v http://127.0.0.1:8080/
docker compose ps
docker compose logs --tail=100 core
```

Common causes:

- `core` is not started;
- The port is not 8080;
- The container is bound to `127.0.0.1` but Nginx accesses the wrong address;
- SELinux blocks Nginx from connecting to the local port (check audit logs).

### 9.4 Container exits immediately on start / 500

Check logs:

```bash
docker compose logs --tail=200 core
```

Common causes are `settings.yml` YAML indentation errors, an empty `secret_key`, or an invalid `base_url`. Revert the config to the minimal version and start again, adding sections back one at a time.

### 9.5 Home page loads but search returns 0 results

Check `unresponsive_engines` first:

```bash
curl -fsS --get 'http://127.0.0.1:8080/search' \
  --data-urlencode 'q=test' \
  --data-urlencode 'format=json' \
  | jq '.unresponsive_engines'
```

If it is `Suspended: CAPTCHA` or `too many requests`, it is an upstream engine limit, not a Docker config issue. Change engines, change the egress IP, or lower the rate.

### 9.6 Permission / SELinux errors

- The official compose uses `:Z` mounts; do not remove them on SELinux systems;
- Confirm `core-config` is readable;
- Do not use `chmod 777`;
- Check the ownership warning in `docker compose logs core`;
- The official entry script tries to fix ownership by default; if you changed `FORCE_OWNERSHIP`, restore the default or fix it manually.

### 9.7 Port already in use

```bash
sudo ss -lntp | grep ':8080'
```

After changing `SEARXNG_PORT` in `.env`:

```bash
docker compose up -d
```

Note: after changing the port, update the DSH instance URL too.

### 9.8 Broken pages / CSRF failures under HTTPS

`server.base_url` must exactly match the browser address (scheme, domain, port, trailing `/`). After switching to HTTPS:

```bash
docker compose restart core
```

Clear browser cookies once and retry.

### 9.9 Limiter reports Valkey connection failure

Confirm:

```bash
docker compose ps
docker compose logs --tail=100 valkey
```

`settings.yml` should contain:

```yaml
valkey:
  url: valkey://valkey:6379/0
```

Not the old guide's `redis://redis:6379/0`.

### 9.10 Image pull failure

Docker Hub rate-limits anonymous pulls. You can switch to the GHCR image:

```yaml
image: ghcr.io/searxng/searxng:${SEARXNG_VERSION:-latest}
```

Or log in to Docker Hub and retry. Do not pull SearXNG from an unknown image registry.

## 10. Security checklist

Confirm each item before going live:

- [ ] `SEARXNG_HOST=127.0.0.1`; only 80/443 open publicly;
- [ ] Nginx/Caddy has TLS and HTTP automatically redirects to HTTPS;
- [ ] Basic Auth / VPN / other access control in place;
- [ ] `secret_key` is random and not committed to Git;
- [ ] `search.formats` enables only needed formats (at least `html` + `json`);
- [ ] Public instances enable limiter and Valkey;
- [ ] `.env` and `settings.yml` permissions are not 644/777;
- [ ] Image tag is pinned and backed up before upgrades;
- [ ] Logs contain no credentials;
- [ ] You know SearXNG is not an anonymity network and queries still reach upstream engines;
- [ ] You do not use SearXNG to bypass logins, paywalls, or CAPTCHAs.

## 11. Appendix: DSH config quick reference

```yaml
search:
  adapter: searxng
  adapters:
    searxng:
      instances:
        - url: https://search.example.com
          enabled: true
          label: home
      engines: []
      categories:
        - general
      language: zh-CN
      safesearch: 1
      pages: 1
      maxResults: 10
      strategy: ordered
      method: GET
      format: auto
      auth:
        type: basic
      requestTimeoutMs: 12000
      deadlineMs: 45000
      retries: 1
      cacheTtlMs: 300000
```

If the instance has no auth, change `auth.type` to `none`. If using a Bearer gateway, change it to `bearer` and store the token in DSH credentials.

## 12. Official references

- [SearXNG container installation](https://docs.searxng.org/admin/installation-docker.html)
- [Official Compose template](https://github.com/searxng/searxng/blob/master/container/docker-compose.yml)
- [Official `.env.example`](https://github.com/searxng/searxng/blob/master/container/.env.example)
- [`server:` settings](https://docs.searxng.org/admin/settings/settings_server.html)
- [`search:` settings](https://docs.searxng.org/admin/settings/settings_search.html)
- [`valkey:` settings](https://docs.searxng.org/admin/settings/settings_valkey.html)
- [Nginx reverse proxy](https://docs.searxng.org/admin/installation-nginx.html)
- [Limiter](https://docs.searxng.org/admin/searx.limiter.html)
- [Search API](https://docs.searxng.org/dev/search_api.html)
- [Docker Engine installation](https://docs.docker.com/engine/install/)
- Companion guide: [Jina Reader Linux Docker deployment and usage](jina-reader-docker-linux.md)
- Project config: [README - SearXNG search settings](../README.md#searxng-search-settings)

## 13. What this guide did not verify for you

- It did not start Docker containers locally;
- It did not verify whether your upstream engines are CAPTCHA'd/rate-limited;
- It did not apply for a domain and certificate for you;
- It did not verify your cloud provider firewall, SELinux/AppArmor policies;
- It did not verify whether public-abuse protection is sufficient.

These must be run item by item on your target host using the acceptance commands in sections 5 and 6. Deployment complete is not search quality complete; SearXNG result quality depends on upstream engines and the egress network you choose.
