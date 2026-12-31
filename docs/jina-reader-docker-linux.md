# Jina Reader Linux Docker deployment and usage guide

> Audience: self-host Jina Reader on Linux and connect it to `dsh-search-tools` / DeepSeek Harness `web_fetch` and `web_research`.
>
> This guide follows the Jina Reader open-source branch (`jina-ai/reader`) current `main` branch and the official image `ghcr.io/jina-ai/reader:oss`; configuration checked on **2026-10-23**.
>
> Note: the development machine used to write this guide did not have Docker installed, so the container commands were not actually started locally; the image, ports, API headers, and cache variables were checked against the official README, `CONTRIBUTING.md`, and source code, with step-by-step acceptance commands. Before going live, verify on a test machine first.

## 1. First, understand what Jina Reader is and is not

Jina Reader turns any URL into content suitable for LLM reading:

```text
Target web page / PDF / Office file
        |
        v
+--------------------------------------+
| Jina Reader container                |
|  - headless Chrome (browser)         |
|  - curl / auto lightweight fetching  |
|  - PDF.js / LibreOffice              |
|  - Markdown / HTML / text output     |
+--------------------------------------+
        |  JSON: data.content / data.html / data.text
        v
DSH web_fetch / web_research
```

It **is**:

- A fetch service that turns web pages, PDFs, and Word/Excel/PowerPoint files into Markdown;
- Supports headless Chrome, so it handles many SPA/CSR pages;
- Supports CSS selectors, iframes, Shadow DOM, cache control, and timeouts;
- Can be self-hosted on localhost/intranet so page content need not go through Jina's SaaS.

It **is not**:

- A logged-in browser; it will not log in for you, bypass paywalls, or solve CAPTCHAs;
- An anonymous proxy; the Reader still visits the target site with its own egress IP;
- Complete SSRF protection. The Reader re-resolves the target DNS and may follow redirects/browser navigation, so a self-hosted Reader must restrict its network egress;
- The open-source OSS image has no authentication/rate-limit layer for direct public use by default. **Do not** expose port `3000` directly to the public internet.

Official references:

- [Jina Reader repository](https://github.com/jina-ai/reader)
- [Self-host with Docker (README)](https://github.com/jina-ai/reader#self-host-with-docker)
- [Environment variable table](https://github.com/jina-ai/reader/blob/main/CONTRIBUTING.md#environment-variables)
- [Supported request headers source](https://github.com/jina-ai/reader/blob/main/src/dto/crawler-options.ts)
- [Reader API docs](https://r.jina.ai/docs)

## 2. Prerequisites

### 2.1 System and resources

The official image provides both amd64 and arm64 builds. Recommended:

| Item | Minimum | Recommended |
|---|---:|---:|
| Linux | x86_64/arm64 capable of running Docker | Debian 12/13, Ubuntu 22.04/24.04 |
| CPU | 1 core | 2+ cores |
| Memory | 1 GB | 2 GB+ |
| Shared memory `/dev/shm` | Docker default 64 MB is insufficient | `--shm-size=1g` or Compose `shm_size: 1gb` |
| Disk | 1 GB | 3 GB+ (the image itself includes Chrome/LibreOffice) |

Chrome is sensitive to `/dev/shm`; too little shared memory causes `Target closed`, `Page crashed`, or random timeouts. `shm_size` in Compose is not optional; keep it.

### 2.2 Install Docker

Using Debian / Ubuntu as an example:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl jq openssl

sudo install -m 0755 -d /etc/apt/keyrings
. /etc/os-release
curl -fsSL "https://download.docker.com/linux/${ID}/gpg" \
  | sudo tee /etc/apt/keyrings/docker.asc >/dev/null
sudo chmod a+r /etc/apt/keyrings/docker.asc

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/${ID} ${VERSION_CODENAME} stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null

sudo apt-get update
sudo apt-get install -y \
  docker-ce docker-ce-cli containerd.io \
  docker-buildx-plugin docker-compose-plugin

sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"
```

After logging in again (or running `newgrp docker`), verify:

```bash
docker version
docker compose version
docker run --rm hello-world
```

Official installation docs: <https://docs.docker.com/engine/install/>

### 2.3 Port plan

The image exposes two ports:

| Container port | Protocol | Purpose |
|---:|---|---|
| `8080` | HTTP/2 cleartext (h2c) | Used by Cloud Run and similar production environments; plain `curl` needs `--http2-prior-knowledge` |
| `8081` | HTTP/1.1 | Used by plain `curl`, browsers, and Nginx reverse proxy |

**Map `8081` for DSH / Nginx.** If you map `8080` to plain `curl`, you will likely get a connection reset or empty response; the service is up, but the protocol does not match.

This guide uses:

```text
Host 127.0.0.1:3000  ->  container 8081/tcp
```

## 3. Start the Reader

### 3.1 Directory

```bash
sudo mkdir -p /opt/jina-reader
sudo chown -R "$USER":"$USER" /opt/jina-reader
cd /opt/jina-reader
```

### 3.2 Compose file

Create `compose.yaml`:

```yaml
name: jina-reader

services:
  reader:
    image: ghcr.io/jina-ai/reader:oss
    container_name: jina-reader
    restart: unless-stopped

    # Bind to localhost only; access via Nginx / SSH tunnel / VPN
    ports:
      - "127.0.0.1:3000:8081"

    # Chrome needs enough shared memory
    shm_size: "1gb"

    # Adjust resource limits to the machine; too small and Chrome gets OOM-killed
    mem_limit: "2g"
    cpus: "2.0"

    # No persistent data by default; for S3-compatible cache, see 7.2
    # environment:
    #   GCP_STORAGE_ENDPOINT: https://s3.example.com
    #   GCP_STORAGE_BUCKET: reader-cache
    #   GCP_STORAGE_ACCESS_KEY: ...
    #   GCP_STORAGE_SECRET_KEY: ...
```

Start:

```bash
docker compose up -d
docker compose ps
docker compose logs -f reader
```

Once the logs show the listening message, `Ctrl-C` exits the logs (it does not stop the container).

### 3.3 Equivalent command without Compose

```bash
docker run -d \
  --name jina-reader \
  --restart unless-stopped \
  -p 127.0.0.1:3000:8081 \
  --shm-size=1g \
  --memory=2g \
  --cpus=2 \
  ghcr.io/jina-ai/reader:oss
```

`--rm` is only suitable for temporary trial runs; use `--restart unless-stopped` in production, not `--rm`.

### 3.4 First acceptance check

Test the simplest GET first:

```bash
curl -fsS 'http://127.0.0.1:3000/https://example.com/' | head -40
```

You should see Markdown text (possibly including `Title:`, `URL Source:`, and the body). If it fails:

- Connection reset: check whether you mapped `8080` to plain curl; use `8081`;
- `Connection refused`: check `docker compose ps` to see whether the container is Up;
- Container exits immediately on start: `docker compose logs --tail=100 reader`;
- Target site timeout: try `https://example.com/` first to rule out the target site.

Then test the POST + JSON form that DSH actually uses:

```bash
curl -fsS -X POST 'http://127.0.0.1:3000/' \
  -H 'Accept: application/json' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -H 'X-Respond-With: markdown' \
  -H 'X-Engine: browser' \
  -H 'X-Timeout: 25' \
  --data-urlencode 'url=https://example.com/' \
  | jq '{code, status, title: .data.title, chars: (.data.content | length)}'
```

Expect `code/status` to be success values and `data.content` to be non-empty. The DSH Jina adapter reads exactly `data.content` (Markdown mode), `data.html` (HTML mode), or `data.text` (text mode).

> If this returns 401/403 while you are calling a local Reader directly, it is usually not Reader authentication but a target site or proxy issue; check `docker compose logs` first. For hosted `https://r.jina.ai/`, 401/403 should first prompt an API key check.

## 4. API usage

### 4.1 Two basic forms

**GET: append the URL directly after the Reader address**

```bash
curl -fsS 'http://127.0.0.1:3000/https://en.wikipedia.org/wiki/Artificial_intelligence' \
  | head -60
```

**POST: put the target URL in the form `url` field**

```bash
curl -fsS -X POST 'http://127.0.0.1:3000/' \
  -H 'Accept: application/json' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  --data-urlencode 'url=https://example.com/' \
  | jq '.data.content' -r | head -40
```

DSH uses **POST + `url=` form**, so `#`, `?`, and special characters in the target URL are not mis-split, and it also suits SPA hash routes.

### 4.2 Response formats

- Without `Accept: application/json`: usually returns plain text/Markdown;
- With `Accept: application/json`: returns a JSON envelope with the body in `data.content` (or `data.html` / `data.text`);
- `X-Respond-With: markdown`: Markdown;
- `X-Respond-With: html`: HTML;
- `X-Respond-With: text`: plain text;
- Some versions also support `frontmatter`, `screenshot`, `pageshot`, etc.; consult `https://r.jina.ai/docs` and the OSS version you run.

### 4.3 Common request headers

| Header | Example | Purpose |
|---|---|---|
| `X-Respond-With` | `markdown` | Output Markdown; also supports `html` / `text` |
| `X-Engine` | `browser` | Force headless Chrome; `auto` lets the Reader choose |
| `X-Timeout` | `30` | Reader wait budget, max 180 seconds |
| `X-Wait-For-Selector` | `main` | Wait for a CSS element before extracting |
| `X-Target-Selector` | `article` | Extract only matching elements |
| `X-Remove-Selector` | `nav, .ads` | Remove navigation/ads before extraction |
| `X-No-Cache` | `true` | Bypass cache and require a live fetch |
| `X-With-Iframe` | `true` | Include iframe content |
| `X-With-Shadow-Dom` | `true` | Include Shadow DOM content |
| `X-Locale` | `zh-CN` | Browser locale |
| `X-User-Agent` | `Mozilla/5.0 ...` | Override target page UA |
| `X-Retain-Images` | `none` / `all` | Whether to keep images |
| `X-Retain-Links` | `all` / `none` | Whether to keep links |
| `X-Proxy-Url` | `http://proxy:8080` | Specify an upstream proxy; **high risk, see section 6** |

Notes:

- `X-Timeout` is the Reader's wait budget, not DSH's hard timeout. DSH also has the outer `web_fetch` 30-second tool timeout; if you set the Reader above 30 seconds, you must also raise DSH `tool-web.fetchTimeoutMs`.
- `X-Engine: browser` is slower but executes JS; static pages can use the default `auto` first.
- `X-With-Iframe` / `X-With-Shadow-Dom` increase fetch time and failure probability; enable only when the target page really needs them.
- `X-Proxy-Url` lets the Reader access intranet proxies; do not expose a Reader with this capability to untrusted users.

### 4.4 SPA / hash routes

For hash routes such as `https://example.com/#/route`, you must use POST and form-encode `url`:

```bash
curl -fsS -X POST 'http://127.0.0.1:3000/' \
  -H 'Accept: application/json' \
  -H 'X-Respond-With: markdown' \
  -H 'X-Engine: browser' \
  -H 'X-Timeout: 30' \
  --data-urlencode 'url=https://example.com/#/route' \
  | jq -r '.data.content' | head -80
```

### 4.5 CSS selectors and waiting

```bash
curl -fsS -X POST 'http://127.0.0.1:3000/' \
  -H 'Accept: application/json' \
  -H 'X-Respond-With: markdown' \
  -H 'X-Engine: browser' \
  -H 'X-Wait-For-Selector: article' \
  -H 'X-Target-Selector: article' \
  -H 'X-Remove-Selector: nav, aside, .ads' \
  --data-urlencode 'url=https://example.com/article' \
  | jq -r '.data.content' | head -100
```

Selectors are CSS selectors; `X-Remove-Selector` supports comma-separated selectors. A bad selector does not necessarily fail the request, but may yield an empty body or the whole page; confirm with a small `curl` sample first.

### 4.6 PDF / Office

The image includes Chrome, PDF.js, and LibreOffice, plus CJK fonts. Fetch a PDF or Office file directly:

```bash
curl -fsS -X POST 'http://127.0.0.1:3000/' \
  -H 'Accept: application/json' \
  -H 'X-Respond-With: markdown' \
  --data-urlencode 'url=https://www.nasa.gov/wp-content/uploads/2023/01/55583main_vision_space_exploration2.pdf' \
  | jq -r '.data.content' | head -80
```

If PDF parsing fails, first confirm:

- The URL itself is accessible (not a file behind login/paywall);
- The file is not a scanned image with no extractable text;
- The container has enough memory (PDF.js/Office conversion consumes memory);
- The target site does not block the Reader's UA/IP.

### 4.7 Cache

The default OSS container is **stateless and uncached**: every request fetches the target URL live. When caching is needed, the official image supports S3-compatible storage through these environment variables:

```yaml
environment:
  GCP_STORAGE_ENDPOINT: https://s3.example.com
  GCP_STORAGE_BUCKET: reader-cache
  GCP_STORAGE_ACCESS_KEY: "..."
  GCP_STORAGE_SECRET_KEY: "..."
  GCP_STORAGE_REGION: us-east-1   # optional
```

After configuring, restart the container:

```bash
docker compose up -d
```

To force fresh content, add:

```bash
-H 'X-No-Cache: true'
```

> The `GCP_` variable names are historical; they can actually point to MinIO or other S3-compatible services. Cache bucket permissions, lifecycle, and sensitive-content retention policy are your responsibility.

### 4.8 Typical errors

| Symptom | Likely cause | Handling |
|---|---|---|
| Connection reset / empty response | Using `8080` h2c as HTTP/1.1 | Map `8081`, or add `--http2-prior-knowledge` to curl |
| 401/403 | Invalid hosted API key; reverse-proxy Bearer mismatch; target site rejects | Check `Authorization`, Nginx logs, and the target URL separately |
| 429 | Hosted service rate limit; self-built reverse-proxy rate limit | Lower frequency; check Nginx `limit_req` for self-hosted |
| 504/timeout | Slow target page, `X-Timeout` too short, insufficient Chrome resources | Raise timeout/memory; try `example.com` first to rule out target issues |
| Empty `data.content` | Bad selector, JS-only target page, anti-bot | Switch to `browser`, add a wait selector, or change target |
| PDF garbled/fails | Scanned file, fonts, memory, protected file | Change source, add memory, confirm it is not behind a paywall |
| Container OOM-killed | Too little memory, many Chrome tabs | Add memory, limit concurrency |

## 5. Connect DSH / dsh-search-tools

### 5.1 Configure in the settings page

1. Open DSH **Settings -> Search Tools -> Fetch**.
2. Choose **Jina Reader** as the backend.
3. Endpoint:
   - Local Reader: `http://127.0.0.1:3000/`
   - Reverse-proxy Reader: `https://reader.example.com/`
   - Hosted Jina: `https://r.jina.ai/`
4. API key:
   - Local Reader without auth: leave empty;
   - Reverse-proxy Bearer: enter the same token as Nginx;
   - Hosted Jina: enter `JINA_API_KEY`.
5. Fetch engine: choose `browser` when JS rendering is needed; static pages can start with `auto`.
6. Response mode: usually `markdown`; choose `html` when HTML should go to local Readability.
7. Timeout: default `25000` ms; if the target site is slow, raise to 30000-60000, and see 5.4.
8. Enable `noCache`, `includeIframes`, `includeShadowDom`, selectors, and image/link retention as needed.
9. Click **Test** first and confirm the body is returned; then **Save and apply**.
10. To take over built-in `web_fetch`, enable **Take over built-in fetch** on **Overview**; if you only use `web_research`, takeover is optional.

### 5.2 Local connection example

```yaml
fetch:
  adapter: jina-reader
  adapters:
    jina-reader:
      endpoint: http://127.0.0.1:3000/
      engine: browser
      responseMode: markdown
      timeoutMs: 25000
      maxResponseBytes: 5000000
      maxBodyChars: 200000
      noCache: false
      respectRobots: true
      retainImages: none
      retainLinks: all
```

Plain HTTP is allowed when `endpoint` is loopback; a remote endpoint must be HTTPS. This is a hard validation in the DSH adapter.

### 5.3 Division of work with SearXNG

- SearXNG handles **search**: the search phase of `web_search` and `web_research`;
- Jina Reader handles **fetch**: the body-fetch phase of `web_fetch` and `web_research`;
- Both can be enabled at once, but there is only one currently selected fetch backend. Switching the fetch backend does not affect search config.

### 5.4 Timeout chain

```text
DSH web_fetch tool timeout (default 30s)
  +-- jina-reader local timeoutMs (default 25s)
       +-- Reader X-Timeout (local timeoutMs - 1s)
            +-- Target site response
```

If you set the Reader's `timeoutMs` to 60s:

1. jina-reader sends `X-Timeout: 59`;
2. But DSH `web_fetch`'s default 30s still returns `TOOL_TIMEOUT` first;
3. You must also raise DSH `tool-web.fetchTimeoutMs`, otherwise the Reader never gets to wait 59s.

Do not tune only the Reader side and assume "long tasks are supported".

### 5.5 Verify with a model

In a DSH session:

```text
Use web_fetch to fetch https://example.com/ and tell me the page title.
```

Or use `web_research` and ask the model to search first and then fetch bodies. When verifying, check:

- Whether the settings page **Test** passes;
- Whether `web_fetch` returns a title/body;
- Whether logs show `JINA_TIMEOUT`, `JINA_BAD_RESPONSE`, `JINA_TARGET_BLOCKED`, etc.;
- Whether the target URL is a public address (DSH rejects loopback/private addresses; this is expected).

### 5.6 Hosted Jina vs self-hosted

| Item | Hosted `https://r.jina.ai/` | Self-hosted `http://127.0.0.1:3000/` |
|---|---|---|
| Data path | Target URL sent to Jina | Page fetched inside the local Reader |
| API key | Recommended; anonymous has rate limits | Usually not needed; reverse proxy can add Bearer |
| Rate limit | On Jina's side | No built-in limit by default; add Nginx yourself |
| Auth | API key | Access control unconfigured by default; must restrict access |
| Capability/version | Maintained centrally by Jina | Depends on the `oss` image you pull |
| Cache | May have server-side cache | Stateless by default; optional S3 |
| Egress IP | Jina's IP | Your server IP |

## 6. Production security: treat it as "a service that visits arbitrary URLs"

This is the most important section of this guide. Jina Reader's function is fundamentally "let the server visit a URL supplied by the user". DSH does a public-target guard before sending, but the Reader still re-resolves DNS and follows redirects and browser navigation, so:

- DSH's pre-check is **best-effort**, not connection-level SSRF protection;
- A self-hosted Reader must restrict network egress;
- Do not put the Reader in the same trust domain as sensitive intranet services, cloud metadata, or the Docker socket.

### 6.1 Minimum requirements

- Bind only `127.0.0.1`; public access must go through Nginx/Caddy + TLS + Bearer;
- Do not map `3000` to `0.0.0.0`;
- Do not run the Reader container with `--network host`;
- Do not mount `/var/run/docker.sock`;
- Do not give the container `--privileged`;
- Do not place cloud credentials, internal admin panels, databases, or other sensitive services on the same machine;
- The container runs as the non-root `jina` user (already set by the official Dockerfile); do not force it back to root.

### 6.2 Restrict egress

The Reader needs public internet access, so you cannot fully disconnect it with Docker's `internal` network. The right approach is to restrict the Reader container subnet on the **host firewall/cloud security group/network policy**:

At minimum deny:

- `127.0.0.0/8`
- `10.0.0.0/8`
- `172.16.0.0/12`
- `192.168.0.0/16`
- `169.254.0.0/16` (including cloud metadata `169.254.169.254`)
- `::1/128`, `fc00::/7`, `fe80::/10`

Illustrative (**do not copy directly; confirm the subnet with `docker network inspect` first**):

```bash
# Show the Reader container network and subnet
docker network inspect jina-reader_default \
  --format '{{range .IPAM.Config}}{{.Subnet}}{{end}}'

# Assume the Reader subnet is 172.20.0.0/16
# Prefer doing this centrally in cloud security groups / host nftables, not inside a running container
sudo iptables -I DOCKER-USER -s 172.20.0.0/16 -d 10.0.0.0/8 -j REJECT
sudo iptables -I DOCKER-USER -s 172.20.0.0/16 -d 172.16.0.0/12 -j REJECT
sudo iptables -I DOCKER-USER -s 172.20.0.0/16 -d 192.168.0.0/16 -j REJECT
sudo iptables -I DOCKER-USER -s 172.20.0.0/16 -d 169.254.0.0/16 -j REJECT
```

On cloud hosts, also block the metadata service through security groups/network ACLs; do not rely only on container config.

### 6.3 Add Bearer to the reverse proxy

The DSH Jina adapter sends only **`Authorization: Bearer <JINA_API_KEY>`**, not Basic Auth. So a self-hosted Reader that needs remote access should use a Bearer gateway, not Nginx `auth_basic`.

First generate a long random token:

```bash
openssl rand -hex 32
```

Save the token as DSH `JINA_API_KEY` and write it into the Nginx `map` (only in a config file with mode 600).

`/etc/nginx/conf.d/jina-reader-auth.conf`:

```nginx
map $http_authorization $reader_ok {
    default 0;
    "Bearer REPLACE_WITH_LONG_RANDOM_TOKEN" 1;
}

limit_req_zone $binary_remote_addr zone=reader_limit:10m rate=2r/s;
```

`/etc/nginx/sites-available/jina-reader.conf`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name reader.example.com;

    location / {
        # Put only inside location /; putting it at server level blocks certbot's HTTP-01 challenge
        if ($reader_ok = 0) {
            return 401;
        }

        limit_req zone=reader_limit burst=10 nodelay;

        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;

        proxy_set_header Host $host;
        proxy_set_header Connection "";
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_read_timeout 180s;
        proxy_send_timeout 180s;
        client_max_body_size 10m;
    }
}
```

Enable and obtain a certificate:

```bash
sudo ln -s /etc/nginx/sites-available/jina-reader.conf /etc/nginx/sites-enabled/jina-reader.conf
sudo nginx -t
sudo systemctl reload nginx
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d reader.example.com
```

Verify:

```bash
# No token: should be 401
curl -i 'https://reader.example.com/https://example.com/' | head

# With token: should be 200
curl -fsS -H 'Authorization: Bearer REPLACE_WITH_LONG_RANDOM_TOKEN' \
  'https://reader.example.com/https://example.com/' | head
```

Then in DSH:

- Endpoint: `https://reader.example.com/`
- API key: the same token as in Nginx

> Do not write the token into Git, public compose files, or chat logs. When the Nginx config contains a token, `chmod 600` it and rotate it regularly.

### 6.4 When you do not need public access

- Local only: keep `127.0.0.1:3000` and no reverse proxy;
- Remote work: SSH tunnel `ssh -L 3000:127.0.0.1:3000 user@server`;
- Team: Tailscale / WireGuard intranet access; do not expose 3000 publicly.

### 6.5 Other risks

- **X-Proxy-Url / X-Proxy**: lets the Reader use a proxy you specify; if an attacker controls this header, they can use the Reader to reach networks behind the proxy. Do not open the Reader to untrusted users.
- **Cache**: S3 cache retains target page content; set lifecycle, access control, and encryption.
- **Logs**: Reader/reverse-proxy logs may contain full target URLs (including query parameters); redact/shorten retention per privacy requirements.
- **Supply chain**: `oss` is a mutable tag; pin a digest in production.
- **Law/terms**: the Reader does not bypass paywalls; fetching remains subject to target site terms and local law.

## 7. Day-to-day operations

### 7.1 Status and logs

```bash
cd /opt/jina-reader
docker compose ps
docker compose logs --tail=100 reader
docker stats --no-stream jina-reader
```

### 7.2 Cache (optional)

Stateless by default; for cross-request caching, use the official S3-compatible variables (see 4.7). To connect a local MinIO, start a separate MinIO service, point `GCP_STORAGE_ENDPOINT` at it, and create a bucket. Cache is not required for DSH to work; get the uncached mode working first, then consider cache.

### 7.3 Update

```bash
cd /opt/jina-reader
docker compose pull
docker compose up -d
docker compose ps
```

Record the current image digest before upgrading so you can roll back:

```bash
docker inspect ghcr.io/jina-ai/reader:oss \
  --format '{{index .RepoDigests 0}}'
```

Pin the digest in production:

```yaml
image: ghcr.io/jina-ai/reader@sha256:REPLACE_WITH_DIGEST
```

Pinning a tag also reduces surprises, but `oss` is still a mutable tag; a digest is the immutable reference.

### 7.4 Backup

The Reader has no persistent data by default; what needs backing up is:

- `compose.yaml`;
- `.env` / Nginx config (encrypt/restrict permissions if it contains tokens);
- If you added a cache bucket yourself, back up the bucket policy, not the container.

```bash
sudo mkdir -p /var/backups/jina-reader
tar czf "/var/backups/jina-reader/jina-reader-$(date +%F).tgz" \
  -C /opt/jina-reader compose.yaml
```

### 7.5 Uninstall

```bash
cd /opt/jina-reader
docker compose down
docker image rm ghcr.io/jina-ai/reader:oss
```

There are no named volumes by default; if you added cache or local storage, confirm the data location before deleting.

## 8. Troubleshooting

### 8.1 `curl` no response / connection reset

**Most common cause**: mapping container `8080` (h2c) to a plain HTTP/1.1 client.

```bash
# Correct: map 8081
docker run --rm -p 3000:8081 ghcr.io/jina-ai/reader:oss
```

If you really want to use `8080`:

```bash
curl --http2-prior-knowledge 'http://127.0.0.1:8080/https://example.com/'
```

For Nginx reverse proxy use `8081`, not the h2c port.

### 8.2 Container exits immediately on start

```bash
docker compose logs --tail=200 reader
docker inspect jina-reader --format '{{.State.ExitCode}}'
```

Common causes:

- Image pull failure / architecture mismatch;
- Port already in use;
- Memory/shared memory too small;
- Host lacks kernel capabilities Chrome needs (very rare; prefer the official image over self-building).

### 8.3 502 Bad Gateway

```bash
curl -v http://127.0.0.1:3000/https://example.com/
docker compose ps
docker compose logs --tail=100 reader
```

Check whether Nginx `proxy_pass` is `127.0.0.1:3000` and whether the Reader listens on `8081`.

### 8.4 401 / 403

- **401**: Nginx Bearer mismatch, or invalid hosted Jina API key;
- **403**: target site rejects the Reader (anti-bot, region restriction, paywall), or hosted Jina permission/quota issue.

Test the local Reader directly to separate "the Reader itself" from "the target site":

```bash
curl -i -X POST 'http://127.0.0.1:3000/' \
  -H 'Accept: application/json' \
  --data-urlencode 'url=https://example.com/'
```

If direct local access returns 200 but through Nginx returns 401, the problem is the reverse-proxy token; if direct local access also returns 403, the problem is the target site/egress IP.

### 8.5 429

- Hosted Jina: lower request frequency, configure an API key; free quota/anonymous limits change;
- Self-hosted: check Nginx `limit_req` and whether other processes are hammering the Reader;
- Do not solve public abuse by turning off rate limiting.

### 8.6 Timeout

```bash
time curl -fsS -X POST 'http://127.0.0.1:3000/' \
  -H 'Accept: application/json' \
  -H 'X-Engine: browser' \
  -H 'X-Timeout: 60' \
  --data-urlencode 'url=https://example.com/' \
  | jq -r '.data.content | length'
```

If 60 seconds still fails:

- The target page may be very heavy/blocked;
- Chrome memory is insufficient;
- `X-Wait-For-Selector` waited for an element that never appears;
- The target site restricts data-center IPs.

On the DSH side, also check whether `tool-web.fetchTimeoutMs` is greater than the Reader timeout.

### 8.7 OOM / Chrome crash

```bash
docker stats --no-stream jina-reader
docker inspect jina-reader --format '{{.HostConfig.ShmSize}}'
```

Handling:

- `shm_size: "1gb"` (or `--shm-size=1g`);
- Raise `mem_limit`;
- Reduce concurrency/batch fetching;
- Do not run many PDF/Office conversions at once;
- Check `docker logs` for `Page crashed` or `Target closed`.

### 8.8 PDF / Office parsing failure

- Confirm the image is the latest `oss`; the official image includes LibreOffice/PDF.js;
- Scanned PDFs may have no text layer and need OCR; the Reader is not an OCR service;
- Files protected by login/paywall cannot be fetched by the Reader either;
- Large files need more memory and time.

### 8.9 DSH error code reference

| Error code | Meaning | Check first |
|---|---|---|
| `JINA_AUTH` | 401/403 | API key, Nginx Bearer, hosted quota |
| `JINA_RATE_LIMIT` | 429 | Lower frequency, check rate limiting |
| `JINA_TIMEOUT` | Timeout | Reader logs, target site, DSH tool timeout |
| `JINA_NETWORK` | Cannot reach Reader | Port, container state, DNS, reverse proxy |
| `JINA_HTTP` | Reader returns 5xx/other | Reader logs, image version |
| `JINA_BAD_RESPONSE` | Missing field for the current mode | `Accept: application/json`, `X-Respond-With`, version |
| `JINA_RESPONSE_TOO_LARGE` | Exceeds `maxResponseBytes` | Raise the cap or use a smaller page |
| `JINA_TARGET_BLOCKED` | DSH pre-check rejects target | Target is not a public address; expected security behavior |
| `JINA_INVALID_TARGET` | Invalid target URL | Only http(s) allowed, no credentials |

Note: `JINA_TARGET_BLOCKED` is DSH rejecting before sending, not a Reader response; do not try to bypass it.

### 8.10 CJK garbled text / missing fonts

The official image includes CJK fonts; a self-built image may lack fonts. Prefer the official `ghcr.io/jina-ai/reader:oss`; do not delete fonts and LibreOffice just to "shrink the image".

### 8.11 TLS / certificate errors

- Remote endpoints must be HTTPS;
- The certificate chain must be complete (Nginx uses `fullchain.pem`);
- System time must be correct;
- Self-signed certificates are not trusted by DSH; use Let's Encrypt or a private CA with properly configured trust.

## 9. Security and compliance checklist

- [ ] Reader binds only `127.0.0.1` or a VPN address;
- [ ] Public entry has TLS + Bearer + rate limiting;
- [ ] `3000`/`8080` are not exposed bare to the public internet;
- [ ] Container is non-root, no `--privileged`, no Docker socket mount;
- [ ] Container egress to intranet/cloud metadata is restricted;
- [ ] Reader is not in the same trust domain as sensitive services;
- [ ] Cache bucket has access control and lifecycle;
- [ ] URLs/query parameters in logs are handled per privacy requirements;
- [ ] Image pinned to a digest, rollback point recorded before upgrades;
- [ ] It is clear the Reader does not bypass logins, paywalls, or CAPTCHAs;
- [ ] When using hosted Jina, users are told the target URL leaves the local machine.

## 10. Appendix: official references

- [Jina Reader repository](https://github.com/jina-ai/reader)
- [Self-host with Docker](https://github.com/jina-ai/reader#self-host-with-docker)
- [Environment variables](https://github.com/jina-ai/reader/blob/main/CONTRIBUTING.md#environment-variables)
- [Request headers source](https://github.com/jina-ai/reader/blob/main/src/dto/crawler-options.ts)
- [Reader API docs](https://r.jina.ai/docs)
- [GitHub Container Registry image](https://github.com/jina-ai/reader/pkgs/container/reader)
- [Docker Engine installation](https://docs.docker.com/engine/install/)
- Companion guide: [SearXNG Linux Docker deployment and usage](searxng-docker-linux.md)
- Project Jina config: [README - Jina Reader fetch settings](../README.md#jina-reader-fetch-settings)

## 11. What this guide did not verify for you

- It did not start Docker containers locally;
- It did not verify whether your target sites have anti-bot protection or require login;
- It did not verify whether cloud metadata/intranet egress rules really work;
- It did not verify the current hosted Jina free quota;
- It did not verify your Nginx certificates, DNS, and firewall;
- It did not verify `oss` image compatibility with your DSH version in all edge cases.

Before going live, at least complete:

1. Local `example.com` GET/POST passes;
2. DSH settings page **Test** passes;
3. One real `web_fetch` and one `web_research` pass;
4. Access without token returns 401 and with token returns 200;
5. Access from inside the container to intranet/metadata addresses is blocked (or at least verified in an isolated network);
6. Containers recover automatically after a host reboot.
