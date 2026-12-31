# dsh-search-tools v0.1.0 design and implementation plan (Adapter-first v3)

> Status: **v3 plan confirmed, engineering skeleton started (2026-10-22)**
>
> Implementation note: the repository now has the Host/Client skeleton, adapter registry, stable dispatchers, SearXNG/Readability adapters, settings routes, and the `web_research` tool. Real DSH GUI smoke tests, script-model and real-model `web_research` replays, card rendering, settings-page inline tests/diagnostics/keyboard operation, and activation-hint/empty-state visual acceptance are complete; the real model also called built-in `web_search` and `web_fetch`, with search going through a real SearXNG instance. 0.1.2 completed the settings-page UI/UX revision; 0.1.3 closed audit gaps (Search subpage, Fetch reader, field-level errors, five tab components, action-bar spacing); 0.1.4 completed the config contract, search deadline/fallback, fetch truncation/probe, and research timeout/budget fixes; 0.1.5 added the optional Jina Reader fetch adapter, generic manifest notice, browser/pdf capabilities, and host dynamic timeout; see appendices E/F/G/H. For the architecture quick reference see [architecture.md](architecture.md).
>
> Target repository: `https://github.com/ThzxxArt/dsh-search-tools`
>
> Package name: `dsh-search-tools` (no same-name package found on npm yet; confirm once more before publishing)
>
> Baseline: local DSH checkout `0.2.1-rc.2`, official docs correspond to 0.2.x; Node `^22.19.0 || >=24.0.0`
>
> License: MIT
>
> Revision date: 2026-10-22
>
> **Core v3 change**: from a "SearXNG-only plugin" to a "**search/fetch adapter framework + SearXNG as the first adapter**". The core only knows the adapter interface; adding Exa, Tavily, Brave, Jina Reader, or browser fetching does not change `web.searchProvider`, the settings-page skeleton, or the dispatcher; it only adds an adapter module or npm package.

---

## 0. Conclusion first

The concern is valid: if v0.1.0 wrote `instances`, `engines`, and `auth` directly into plugin Config and the page, adding a second backend would require changing schema, forms, provider registration, and even `web.searchProvider`. This is not a "later" issue; it would lock the architecture on day one.

So v0.1.0 adopts **adapter-first**:

```text
DSH ctx.web
   |
   v
Stable provider: dsh-search-tools (search)
   |  only does three things: pick the adapter, forward calls, report availability
   v
adapter registry: ctx.searchTools
   +-- searxng          <- built into v0.1.0
   +-- exa              <- future built-in or standalone package
   +-- tavily           <- future
   +-- brave            <- future
   +-- external adapter package  <- via ctx.searchTools.registerSearchAdapter()
```

Fetching works the same way:

```text
DSH ctx.web
   |
   v
Stable provider: dsh-search-tools-fetch
   |
   v
fetch adapter registry
   +-- readable-http     <- built into v0.1.0
   +-- jina-reader       <- built into 0.1.5
   +-- browser           <- future (still does not own a browser; calls browser-use)
```

Key benefits:

- **Stable provider id**: `web.searchProvider` is always `dsh-search-tools`; adding backends does not affect DSH config or takeover state.
- **Stable settings-page skeleton**: the page is driven by adapter manifests; a new backend only supplies field descriptions and does not change React pages.
- **Stable config structure**: `search.adapters.<id>` is an open dictionary; adding a backend does not break old YAML.
- **Decoupled runtime**: each adapter handles its own auth, requests, parsing, cache, and probing; the core dispatcher does not care about SearXNG details.
- **Externally extensible**: third-party packages can register adapters without changing core code; the core only checks the contract version.
- **v0.1.0 still ships only SearXNG**: keep the architecture ready, but do not build a pile of empty adapters for the "future".

---

## 1. Why not just "write a few more providers"

DSH `ctx.web` itself can register multiple providers:

```ts
ctx.web.registerSearchProvider(new SearxngProvider())
ctx.web.registerSearchProvider(new ExaProvider())
```

This solves "execution" but not "product":

| Question | Direct multi-provider registration | Adapter-first |
|---|---|---|
| How users choose a backend | Each provider has its own settings page/config | One page, provider picker |
| What to write in `web.searchProvider` | One id per backend; switching requires DSH config edits | Always write `dsh-search-tools` |
| What changes when adding a backend | New package + new settings page + new takeover logic | New adapter module/package |
| Unified testing/diagnostics | Each package builds its own | Core provides unified probe/status/cache |
| External extension | Each plugin can only do its own thing | `ctx.searchTools.registerSearchAdapter()` |
| Future multi-backend aggregation | Need separate orchestration | Can add a composite adapter |

So: **execution still goes through DSH `ctx.web`, but the product layer adds an adapter registry.** This is not re-inventing a provider registry; it separates "config, UI, testing, selection" from the execution seam.

An adapter can also be an independent DSH plugin: if it wants the unified settings page, it registers with `ctx.searchTools`; if it wants full autonomy, it registers directly with `ctx.web`, but then it will not appear on our page. Both paths are valid; the core does not monopolize provider registration.

---

## 2. Architecture

### 2.1 Three layers

```text
+------------------------------------------------------------------+
| Product layer: Settings -> Search Tools
|  - provider picker(SearXNG / Exa / ...)                           |
|  - provider picker (SearXNG / Exa / ...)
|  - manifest-driven generic form
+------------------------------+-----------------------------------+
                               | configForms / routes
+------------------------------v-----------------------------------+
| Core layer: dsh-search-tools
|  - SearchDispatcher(id: dsh-search-tools)                       |
|  - FetchDispatcher(id: dsh-search-tools-fetch)                  |
|  - SearchToolsRegistry(ctx.searchTools)                         |
|  - config schema / YAML / credential refs / diagnostics
+------------------------------+-----------------------------------+
                               | adapter contract
+------------------------------v-----------------------------------+
| Adapter layer
|  searxng adapter(v0.1.0)                                        |
|  readable-http adapter(v0.1.0)                                  |
|  jina-reader adapter(v0.1.5)                                    |
|  Future: exa / tavily / brave / browser / ...
+------------------------------------------------------------------+
```

### 2.2 Stable provider ids

| Capability | id registered in `ctx.web` | What users write in config |
|---|---|---|
| Search | `dsh-search-tools` | `web.searchProvider: dsh-search-tools` |
| Fetch | `dsh-search-tools-fetch` | `web.fetchProvider: dsh-search-tools-fetch` |

Adapter selection lives in the plugin's own config:

```yaml
search:
  adapter: searxng
fetch:
  adapter: readable-http
```

So:

- Adding Exa only changes `search.adapter` to `exa`; `web.searchProvider` stays the same.
- Takeover/restore logic does not need to know the specific backend.
- When the core plugin is disabled, there is only one dangling id to handle, not a pile of provider ids.
- `web_research` automatically follows the current adapter through `ctx.web`; no tool change is needed.

### 2.3 Adapter contract

The core exports a set of pure types and helpers:

```ts
export const ADAPTER_CONTRACT_VERSION = 1

export type FieldKind =
  | 'text' | 'url' | 'textarea'
  | 'number' | 'boolean' | 'select' | 'tags' | 'list'

export interface FieldDescriptor {
  kind: FieldKind
  key: string
  label: string
  hint?: string
  placeholder?: string
  required?: boolean
  min?: number
  max?: number
  step?: number
  options?: Array<{ value: string; label: string }>
  /** subfields of list */
  itemFields?: FieldDescriptor[]
  /** conditional display: dotted path + expected value */
  visibleWhen?: { field: string; equals?: unknown; in?: readonly unknown[] }
  /** group id; corresponds to manifest.groups */
  group?: string
}

export interface SecretRefDescriptor {
  key: string
  ref: string
  label: string
  hint?: string
  group?: string
  visibleWhen?: { field: string; equals?: unknown; in?: readonly unknown[] }
}

export interface AdapterCapabilities {
  auth: Array<'none' | 'bearer' | 'basic' | 'api-key'>
  engines?: boolean
  categories?: boolean
  language?: boolean
  safesearch?: boolean
  timeRange?: boolean
  pagination?: boolean
  domains?: boolean
  proxy?: boolean
}

export interface AdapterManifest {
  contractVersion: 1
  id: string
  label: string
  description: string
  order?: number
  groups?: Array<{ id: string; label: string; description?: string }>
  fields: FieldDescriptor[]
  secretRefs?: SecretRefDescriptor[]
  defaults: Record<string, unknown>
  capabilities: AdapterCapabilities
}

export interface AdapterValidation {
  errors: Array<{ path: string; message: string }>
}

export interface ProbeResult {
  ok: boolean
  code?: string
  message?: string
  latencyMs?: number
  details?: Record<string, unknown>
  /** key = field key, e.g. engines/categories */
  suggestions?: Record<string, string[]>
}

export interface AdapterContext {
  readonly logger: { debug(...args: unknown[]): void; warn(...args: unknown[]): void; error(...args: unknown[]): void }
  readonly resolveSecret: (ref: string) => Promise<string | undefined>
}

export interface SearchAdapter {
  readonly manifest: AdapterManifest
  validate(config: unknown): AdapterValidation
  create(ctx: AdapterContext, getConfig: () => unknown): WebSearchProvider
  probe?(ctx: AdapterContext, config: unknown, signal: AbortSignal): Promise<ProbeResult>
}

export interface FetchAdapter {
  readonly manifest: AdapterManifest
  validate(config: unknown): AdapterValidation
  create(ctx: AdapterContext, getConfig: () => unknown): WebFetchProvider
  probe?(ctx: AdapterContext, config: unknown, signal: AbortSignal): Promise<ProbeResult>
}

/** Optional: dispatcher exposes cache stats/clear; hide when unsupported. */
export interface AdapterCache {
  stats?(): { size: number; hits: number; misses: number }
  clear?(): void
}
```

Constraints:

- **manifest must be JSON-serializable**: no functions, class instances, or Symbols. The UI reads the manifest through a Host route.
- **Secrets never enter config**: `secretRefs` declares credential references; config only contains choices like `auth.type`.
- **`validate` must be a pure function**: no network, no environment reads; it only returns an error list. The Host calls it before save/probe.
- **The provider returned by `create` reads `getConfig()`**: do not capture the config snapshot from initialization; saved page changes must take effect immediately.
- **`probe` uses the passed config + `resolveSecret`**: testing a draft does not persist it.
- **Adapters do not register `ctx.web` directly**: the core dispatcher registers uniformly; otherwise provider-id stability would be bypassed.
- **Contract version mismatch**: the core refuses registration and records the error without affecting other adapters.

### 2.4 Registry service

The core provides `ctx.searchTools`:

```ts
export class SearchToolsRegistry extends Service {
  constructor(ctx: Context) { super(ctx, 'searchTools') }

  registerSearchAdapter(adapter: SearchAdapter): () => void
  registerFetchAdapter(adapter: FetchAdapter): () => void

  listSearchAdapters(): readonly AdapterManifest[]
  listFetchAdapters(): readonly AdapterManifest[]

  getSearchAdapter(id: string): SearchAdapter | undefined
  getFetchAdapter(id: string): FetchAdapter | undefined
}
```

Behavior:

- Validate `contractVersion === 1`.
- Validate that `id` is non-empty and unique; duplicate registration throws.
- Return a disposer; callers manage lifecycle with `ctx.effect`.
- Built-in adapters are registered in the core `apply`; external adapter packages register in their own `apply`.
- Registration/unregistration emits a `searchTools/changed` event (optional), used for page refresh and status updates.
- Do not cache adapter config; the core reads config by namespace.

External adapter package example:

```ts
import type { Context } from '@deepseek-ai/cordis'
import type { SearchAdapter } from 'dsh-search-tools'

export const inject = ['searchTools']

export function apply(ctx: Context): void {
  ctx.effect(() => ctx.searchTools.registerSearchAdapter(exaAdapter), 'exa adapter')
}
```

`exaAdapter` implements `manifest`, `validate`, `create`, and `probe` itself; the core settings page automatically shows the Exa option and fields.

### 2.5 How external adapters are discovered

Host provides:

```text
GET /api/dsh-search-tools/adapters
```

Returns:

```json
{
  "contractVersion": 1,
  "search": [
    {
      "id": "searxng",
      "label": "SearXNG",
      "description": "...",
      "fields": [],
      "secretRefs": [],
      "defaults": {},
      "capabilities": {}
    }
  ],
  "fetch": []
}
```

- Returns only manifests, not functions/instances.
- Fetched when the page opens; a "Refresh adapters" button is provided.
- After an external adapter is installed and enabled, refresh to see it.
- If config exists in YAML for an uninstalled adapter `adapters.<id>`, the page shows "Uninstalled adapter config" under "Advanced", which can be deleted.
- The page does not load external adapter client code; all fields are described by the manifest and rendered by the core page.

### 2.6 Config model

> **Historical design note (0.1.4):** the `search.runtime` / `fetch.runtime`,
> `secretDrafts`, and `contractVersion` in this section and section 3.5 are early v0.1.0 designs, not the current implementation contract. 0.1.x actually
> uses the open dictionaries `search.adapters.<id>` / `fetch.adapters.<id>`; secrets are written only to DSH
> credentials, and probe/preview do not accept draft secrets either. When adding an adapter, follow
> `AdapterManifest` / `SearchAdapter` / `FetchAdapter` in `src/core/types.ts` and
> `src/search/adapters/searxng/*`; the runtime layering in this section is no longer an implementation basis.

```ts
import type { Volatile } from '@deepseek-ai/cordis'

export interface SearchRuntime {
  requestTimeoutMs: number
  deadlineMs: number
  retries: number
  cacheTtlMs: number
  cacheMaxEntries: number
  userAgent: string
  proxy: string
}

export interface SearchSection {
  enabled: boolean
  adapter: string
  maxResults: number
  runtime: SearchRuntime
  /** Open dictionary: key = adapter id, value = adapter's own config */
  adapters: Record<string, Record<string, unknown>>
}

export interface FetchRuntime {
  timeoutMs: number
  maxResponseBytes: number
  maxBodyChars: number
  maxRedirects: number
  userAgent: string
}

export interface FetchSection {
  enabled: boolean
  adapter: string
  runtime: FetchRuntime
  adapters: Record<string, Record<string, unknown>>
}

export interface ResearchConfig {
  enabled: boolean
  maxResults: number
  maxFetch: number
  defaultFetchTop: number
  maxCharsPerPage: number
  maxTotalChars: number
  concurrency: number
  timeoutMs: number
}

export interface ActivationConfig {
  previousSearchProvider: string
  previousFetchProvider: string
}

export interface StoredConfig {
  search: SearchSection
  fetch: FetchSection
  research: ResearchConfig
  activation: ActivationConfig
}

/** Type actually received by the Host plugin: each section is a Volatile reference. */
export interface Config {
  search: Volatile<SearchSection>
  fetch: Volatile<FetchSection>
  research: Volatile<ResearchConfig>
  activation: Volatile<ActivationConfig>
}
```

Why separate `runtime` and `adapters`:

- Timeout, retries, cache, UA, and proxy are common to all backends; put them in `runtime` and write them once on the page.
- Instances, API keys, engines, language, and time range are backend-specific; put them in `adapters.<id>`.
- Adding a backend does not change `runtime` and does not affect other backend configs.
- When switching back to an old backend, the old config is still there and is not lost.

### 2.7 UI driven by manifest

The settings page does not hardcode SearXNG fields. It does three things:

1. Fetch `/adapters` and render the provider picker.
2. Render the generic form from `manifest.groups` + `manifest.fields`.
3. Render password fields from `manifest.secretRefs` and write to DSH credentials.

Adding an adapter only requires:

```ts
manifest: {
  id: 'exa',
  label: 'Exa',
  groups: [{ id: 'main', label: 'Connection' }],
  fields: [
    { kind: 'url', key: 'baseURL', label: 'API URL', group: 'main' },
    { kind: 'select', key: 'searchType', label: 'Search type', options: [...] },
  ],
  secretRefs: [{ key: 'apiKey', ref: 'EXA_API_KEY', label: 'Exa API Key', group: 'main' }],
  defaults: { baseURL: 'https://api.exa.ai', searchType: 'auto' },
  capabilities: { auth: ['api-key'] },
}
```

The settings page does not need to change a single line of React.

**Copy limitation**: manifest `label` / `description` / `groups[].label` / `options[].label` are display strings. Built-in adapters are resolved by the core English/Chinese dictionary via `adapter.<id>.<key>`; external adapters are shown verbatim from the manifest in v0.1.0, with no adapter-level i18n promise. An `i18n` field can be added to the manifest later without breaking v1.

### 2.8 Failures, versions, and compatibility

| Case | Behavior |
|---|---|
| Adapter contract version mismatch | Registration fails, error recorded; page marks "Incompatible" |
| Duplicate adapter id | Registration fails, error recorded; built-in wins |
| Adapter not installed but config exists | Page shows "Uninstalled config"; search reports `ADAPTER_NOT_INSTALLED` |
| Adapter config validation fails | `available()` returns false; status/test shows field errors |
| Adapter throws | Dispatcher converts to `WebError`, code prefix `ADAPTER_`, cause preserved |
| Adapter hangs | Dispatcher passes `signal`; the core does not add another unbounded wait layer |
| Manifest not serializable | Checked at registration; fails and is recorded |
| Multiple core instances | Not supported; the `ctx.searchTools` service is unique |

---

## 3. Config and YAML

### 3.1 Storage location

Single source of truth: the current profile's `cordis.patch.yml`, atomically written by DSH `settings` + `config-editor`, preserving comments, permissions `0600`.

```text
$DSH_HOME/profiles/<profile>/cordis.patch.yml
```

The page is the only editor; users do not need to open this file. Secrets do not go here.

### 3.2 YAML example

```yaml
- id: dsh-search-tools
  name: dsh-search-tools
  config:
    search:
      enabled: true
      adapter: searxng
      maxResults: 10
      runtime:
        requestTimeoutMs: 12000
        deadlineMs: 45000
        retries: 1
        cacheTtlMs: 300000
        cacheMaxEntries: 200
        userAgent: dsh-search-tools/0.1.0 (+https://github.com/ThzxxArt/dsh-search-tools)
        proxy: ''
      adapters:
        searxng:
          instances:
            - url: https://searxng.example.com
              enabled: true
              label: Home
            - url: http://127.0.0.1:8888
              enabled: true
              label: Local
          auth:
            type: bearer
          engines: [google, bing]
          categories: [general]
          language: zh-CN
          safesearch: 1
          timeRange: year
          pages: 1
          strategy: ordered
          method: GET
          format: auto
          includeDomains: []
          excludeDomains: []
    fetch:
      enabled: true
      adapter: readable-http
      runtime:
        timeoutMs: 20000
        maxResponseBytes: 5000000
        maxBodyChars: 2000000
        maxRedirects: 5
        userAgent: dsh-search-tools/0.1.0 (+https://github.com/ThzxxArt/dsh-search-tools)
      adapters:
        readable-http:
          readability: true
          minArticleChars: 200
          maxArticleChars: 200000
          failOpen: true
    research:
      enabled: true
      maxResults: 8
      maxFetch: 8
      defaultFetchTop: 3
      maxCharsPerPage: 12000
      maxTotalChars: 40000
      concurrency: 3
      timeoutMs: 120000
    activation:
      previousSearchProvider: deepseek-official
      previousFetchProvider: http
```

Future Exa addition:

```yaml
search:
  adapter: exa
  adapters:
    searxng: { ... }   # keep it; not lost when switching back
    exa:
      baseURL: https://api.exa.ai
      searchType: auto
      numResults: 10
```

### 3.3 Schema

```ts
const SearchRuntimeSchema = z.object({
  requestTimeoutMs: z.number().step(1).min(1000).max(120000).default(12000),
  deadlineMs: z.number().step(1).min(1000).max(300000).default(45000),
  retries: z.number().step(1).min(0).max(5).default(1),
  cacheTtlMs: z.number().step(1).min(0).max(86_400_000).default(300000),
  cacheMaxEntries: z.number().step(1).min(0).max(10_000).default(200),
  userAgent: z.string().default(DEFAULT_USER_AGENT),
  proxy: z.string().default(''),
})

const FetchRuntimeSchema = z.object({
  timeoutMs: z.number().step(1).min(1000).max(120000).default(20000),
  maxResponseBytes: z.number().step(1).min(1024).max(50_000_000).default(5_000_000),
  maxBodyChars: z.number().step(1).min(1024).max(20_000_000).default(2_000_000),
  maxRedirects: z.number().step(1).min(0).max(10).default(5),
  userAgent: z.string().default(DEFAULT_USER_AGENT),
})

export const Config = z.object({
  search: z.object({
    enabled: z.boolean().default(true),
    adapter: z.string().default('searxng'),
    maxResults: z.number().step(1).min(1).max(20).default(10),
    runtime: SearchRuntimeSchema,
    adapters: z.dict(z.any()).default({}),
  }).volatile(),
  fetch: z.object({
    enabled: z.boolean().default(true),
    adapter: z.string().default('readable-http'),
    runtime: FetchRuntimeSchema,
    adapters: z.dict(z.any()).default({}),
  }).volatile(),
  research: z.object({
    enabled: z.boolean().default(true),
    maxResults: z.number().step(1).min(1).max(20).default(8),
    maxFetch: z.number().step(1).min(1).max(10).default(8),
    defaultFetchTop: z.number().step(1).min(0).max(10).default(3),
    maxCharsPerPage: z.number().step(1).min(1000).max(200_000).default(12000),
    maxTotalChars: z.number().step(1).min(1000).max(500_000).default(40000),
    concurrency: z.number().step(1).min(1).max(8).default(3),
    timeoutMs: z.number().step(1).min(5000).max(600_000).default(120000),
  }).volatile(),
  activation: z.object({
    previousSearchProvider: z.string().default(''),
    previousFetchProvider: z.string().default(''),
  }).volatile(),
})
```

Notes:

- `adapters` is `z.dict(z.any())`, because external adapter fields are unknown at core compile time.
- The page uses the manifest for field-level validation; the Host uses the adapter's `validate()` before save/probe.
- `Config` sections are entirely `.volatile()`, so the page can edit any field and it takes effect hot after save.
- Secrets are not allowed inside `adapters`; secrets go through credentials.

### 3.4 Defaults

| Field | Default | Reason |
|---|---|---|
| `search.enabled` | `true` | Use it when installed; unavailable without an adapter but does not affect loading |
| `search.adapter` | `'searxng'` | The only search adapter in v0.1.0 |
| `search.maxResults` | `10` | Built-in tool defaults to 8; leave margin |
| `search.runtime.requestTimeoutMs` | `12000` | Per request |
| `search.runtime.deadlineMs` | `45000` | Total budget |
| `search.runtime.retries` | `1` | One extra attempt per instance |
| `search.runtime.cacheTtlMs` | `300000` | 5 minutes |
| `search.runtime.cacheMaxEntries` | `200` | Per process |
| `search.runtime.proxy` | `''` | Direct connection |
| `fetch.enabled` | `true` | Register the fetch dispatcher |
| `fetch.adapter` | `'readable-http'` | The only fetch adapter in v0.1.0 |
| `fetch.runtime.timeoutMs` | `20000` | Leave margin for the built-in 30s |
| `fetch.runtime.maxResponseBytes` | `5000000` | Same as built-in |
| `fetch.runtime.maxBodyChars` | `2000000` | Readability needs the full HTML |
| `research.enabled` | `true` | Full functionality |
| `research.maxResults` | `8` | Same as built-in search |
| `research.defaultFetchTop` | `3` | Default 3 pages |
| `research.maxCharsPerPage` | `12000` | Per-page cap |
| `research.maxTotalChars` | `40000` | Total cap |
| `research.concurrency` | `3` | Respect sites |
| `research.timeoutMs` | `120000` | Search + fetch |

SearXNG adapter's own defaults:

| Field | Default |
|---|---|
| `instances` | `[]` |
| `auth.type` | `'none'` |
| `engines` | `[]` |
| `categories` | `['general']` |
| `language` | `'all'` |
| `safesearch` | `1` |
| `timeRange` | `''` |
| `pages` | `1` |
| `strategy` | `'ordered'` |
| `method` | `'GET'` |
| `format` | `'auto'` |
| `includeDomains` / `excludeDomains` | `[]` |

### 3.5 Secrets

| adapter | Ref | Content |
|---|---|---|
| `searxng` | `SEARXNG_TOKEN` | Bearer token |
| `searxng` | `SEARXNG_BASIC_AUTH` | `username:password` (split at the first colon) |
| Future Exa | `EXA_API_KEY` | API key |
| Future Tavily | `TAVILY_API_KEY` | API key |

- The adapter manifest declares `secretRefs`; the page renders password fields and writes via `remote.credentials.set`.
- Host-side `resolveSecret(ref)` prefers `ctx.credentials.resolve(ref)`, falling back to `process.env[ref]` when no credentials service exists.
- YAML only contains `auth.type`, no token/password.
- The page only shows `configured / not configured / source / writable`, never echoes the value.
- Tests may put draft secrets into the request body for that test only; they are not persisted or logged.
- A non-loopback `http:` page shows "Do not enter a token here"; remote deployment must use HTTPS.

### 3.6 Validation, diff, conflicts

**Validation has two layers:**

1. Core: `enabled`, `adapter` exists, `runtime` numeric ranges, `adapters` is an object, `research` cross-field.
2. Adapter: `manifest.fields` required/range/enum + the adapter's own `validate()` (e.g. URL, duplicate instances, auth type).
3. The page maps both layers' errors to field paths and blocks saving; the Host validates again before probe/search.

**Save:**

```ts
const ops: SettingsPathOp[] = []
for (const section of ['search', 'fetch', 'research', 'activation'] as const) {
  if (deepEqual(draft[section], base[section])) {
    ops.push({ op: 'unset', path: [section] })
  } else if (!deepEqual(draft[section], current[section])) {
    ops.push({ op: 'set', path: [section], value: mergeSection(current[section], draft[section]) })
  }
}
await form.mutate(ops, revision)
```

- Same as base -> unset, return to default/deployment value.
- Same as current -> emit no operation.
- Preserve unknown fields: `mergeSection` overlays draft onto current so future adapter config is not lost after upgrade.
- One `mutate` commits atomically; a revision mismatch rejects the whole batch.
- On conflict, keep the draft and show "Config was modified elsewhere"; the user reloads and saves again.
- Do not do "force overwrite".

---

## 4. Search adapter framework

### 4.1 SearchDispatcher

```ts
export class SearchDispatcher implements WebSearchProvider {
  readonly id = 'dsh-search-tools'
  private providers = new Map<string, WebSearchProvider>()

  available(): boolean {
    const cfg = this.readConfig()
    if (!cfg.search.enabled) return false
    const adapter = this.registry.getSearchAdapter(cfg.search.adapter)
    if (adapter === undefined) return false
    const validation = adapter.validate(this.adapterConfig(cfg))
    if (validation.errors.length > 0) return false
    return this.providerFor(adapter).available()
  }

  async search(request: WebSearchRequest, signal?: AbortSignal): Promise<WebSearchResult> {
    const cfg = this.readConfig()
    const adapter = this.registry.getSearchAdapter(cfg.search.adapter)
    if (adapter === undefined) throw new WebError(`search adapter "${cfg.search.adapter}" is not installed`, 'ADAPTER_NOT_INSTALLED')
    const validation = adapter.validate(this.adapterConfig(cfg))
    if (validation.errors.length > 0) {
      throw new WebError(`search adapter "${adapter.manifest.id}" is misconfigured: ${validation.errors[0]!.message}`, 'ADAPTER_CONFIG_INVALID')
    }
    return this.providerFor(adapter).search(request, signal)
  }
}
```

- `providerFor(adapter)` caches a provider instance per adapter to avoid rebuilding cache on every search; the cache key is the adapter object (or `id + registration generation`); after adapter re-registration/HMR the provider is rebuilt and must not keep running old code.
- Pass `create(ctx, () => this.adapterConfig(this.readConfig()))`; the provider reads current config on every operation.
- When the adapter id switches, the old provider stays in the map and is reused when switching back; both are cleaned up on dispose.
- `available()` makes no network request, only local validation.
- Error code prefix `ADAPTER_`, cause preserved; the page maps to Chinese.

### 4.2 Fetch dispatcher

`FetchDispatcher` is analogous:

- id: `dsh-search-tools-fetch`.
- `available()`: `fetch.enabled && adapter exists && validate passes && provider.available()`.
- `fetch()`: delegate to the adapter provider.
- The fetch adapter's `WebFetchProvider` reuses safe implementations such as `HttpFetchProvider`.

### 4.3 Lifecycle

```text
Core apply
  -> create registry
  -> register built-in searxng / readable-http
  -> create dispatchers, register with ctx.web
  -> listen to loader/volatile-update:
       - adapter id changed: providerFor the new adapter
       - config changed: the provider's getConfig() reads new values automatically
       - research.enabled changed: register/unregister web_research
  -> register settings page / routes
  -> dispose: dispose provider, disposer, routes
```

- The adapter's provider instance is held by the dispatcher; when an adapter package unloads, the registry removes it and the dispatcher's `available()` becomes false.
- External adapter registration/unregistration emits `searchTools/changed`; the dispatcher need not rebuild, `available()` reads the registry each time.
- In-flight requests continue with the old provider; new requests use the new adapter. This is acceptable switch semantics.

### 4.4 Probe and cache

**Unified probe route**:

```text
POST /api/dsh-search-tools/probe
{ "kind": "search", "adapterId": "searxng", "config": {...}, "secretDrafts": {...} }
```

- The core finds the adapter, merges defaults, and calls `adapter.probe`.
- An adapter without `probe` returns `{ ok: true, details: { skipped: true } }`; the page shows "This adapter does not support connection testing".
- Probe result `suggestions` fills tags fields (e.g. engines/categories).
- No cache writes, no config writes, no secret logging.

**Cache**:

- Cache is owned by the adapter (e.g. SearXNG's LRU).
- An adapter provider may optionally implement `stats()` / `clear()`; the dispatcher forwards to `/status` and `/cache/clear`.
- The core does not provide a cross-adapter unified cache, to avoid semantic confusion.

### 4.5 SearXNG adapter

#### manifest fields

| group | fields | type |
|---|---|---|
| Instances | `instances` | list: `url`(url), `label`(text), `enabled`(boolean) |
| Auth | `auth.type` | select: none/bearer/basic |
| Behavior | `engines` | tags, probe suggestions |
| Behavior | `categories` | tags, probe suggestions |
| Behavior | `language` | text/select |
| Behavior | `safesearch` | select 0/1/2 |
| Behavior | `timeRange` | select ''/day/week/month/year |
| Behavior | `pages` | number 1-3 |
| Behavior | `strategy` | select ordered/round-robin |
| Behavior | `method` | select GET/POST |
| Behavior | `format` | select auto/json/html |
| Filtering | `includeDomains` | tags |
| Filtering | `excludeDomains` | tags |

secretRefs: 

- `SEARXNG_TOKEN`, visibleWhen `auth.type in ['bearer']`
- `SEARXNG_BASIC_AUTH`, visibleWhen `auth.type in ['basic']`

capabilities: 

```ts
{
  auth: ['none', 'bearer', 'basic'],
  engines: true, categories: true, language: true,
  safesearch: true, timeRange: true, pagination: true, domains: true, proxy: true,
}
```

#### Request

```text
GET  <instance>/search?q=...&format=json&categories=general&language=zh-CN&safesearch=1&time_range=year&pageno=1
POST <instance>/search   (method=POST, body application/x-www-form-urlencoded)
```

- `q`: raw query.
- `format`: `auto` tries JSON first; `json` JSON only; `html` direct HTML.
- `categories` / `engines`: arrays joined by commas; empty arrays omitted.
- `language`: `all` or a specific language.
- `safesearch`: 0/1/2.
- `time_range`: sent only when non-empty.
- `pageno`: when `pages` > 1, loop 1..pages and merge/dedupe.
- Do not send `fetch_count` / `fetch_mode`.

#### Authentication

- bearer: `Authorization: Bearer <token>`.
- basic: `Authorization: Basic base64(user:pass)`.
- `redirect: 'error'` to avoid tokens being carried across cross-origin redirects.
- Error messages contain only the host, never token/query.

#### JSON parsing

Map `url/title/content/publishedDate/published_date` -> `WebSearchSource`; merge `answers[]` and `infoboxes[].content` into `content`; do not output `engine/score`.

Deduplication:

- `normalize-url`: strip `utm_*`/`gclid`, fragment, default ports; normalize scheme/host case.
- For duplicate URLs keep the first, merging longer snippet / more complete `publishedAt`.
- Filter non-http(s), empty URLs, `javascript:`, `mailto:`.
- `includeDomains` / `excludeDomains` suffix match; `example.com` matches `www.example.com`, not `notexample.com`.

#### HTML fallback

When `format=auto`:

1. Request JSON; use JSON on success.
2. HTML response / JSON parse failure / 404 -> parse HTML with cheerio.
3. 401/403 do not downgrade (auth issue).
4. HTML parses no results -> that instance fails; try the next.
5. Throw `SEARXNG_BAD_RESPONSE` only when all instances fail.

Selectors:

```ts
const resultSelectors = ['article.result', '#urls .result', '.result']
const titleSelectors = ['h3 a', 'a.url_header', 'h3']
const snippetSelectors = ['.content', 'p.content', '.result-content']
const urlSelectors = ['a.url_header[href]', 'h3 a[href]', 'a[href]']
```

Add a fixture before changing selectors for a new theme.

#### Multiple instances, retries, budget

```text
for instance in order:
  for attempt in 0..retries:
    try request(instance, attempt)
    if 2xx and parse ok: return
    if 401/403: record auth failure; break to next instance
    if 429/5xx/network: backoff; retry; then next instance
  next instance
throw last error
```

- `strategy=ordered` / `round-robin`.
- Total budget `deadlineMs` uses `AbortSignal.any([signal, AbortSignal.timeout(deadlineMs)])`.
- Per-request `requestTimeoutMs`.
- Retry only 429/5xx/connection errors/timeouts.
- 429/503 read `Retry-After`, never exceeding remaining budget.
- Backoff `min(500ms * 2^attempt + jitter, 5000ms)`.
- When all instances fail, the error includes each host + last error class, without tokens.

#### Cache

- LRU: `max = cacheMaxEntries`, `ttl = cacheTtlMs`.
- key: query + maxResults + engines + categories + language + safesearch + timeRange + pages + strategy + instances + method + format + include/exclude.
- Cache only successful results (including empty results).
- Provide `stats()` / `clear()` to the core routes.

#### probe

#### probe
1. `GET <instance>/config` with auth, timeout 8s, `redirect:'error'`.
2. 2xx JSON: parse version/engines/categories, return suggestions.
3. Non-JSON/404: probe JSON with `/search?q=test&format=json`; HTML 200 counts as reachable but JSON disabled.
4. 401/403 -> `SEARXNG_AUTH`; timeout/network -> `SEARXNG_ALL_FAILED`.

---

## 5. Fetch adapter framework

### 5.1 FetchDispatcher

Isomorphic to the search dispatcher:

- id: `dsh-search-tools-fetch`.
- Select `fetch.adapter`.
- `available()` local validation.
- `fetch()` delegates to the adapter provider.
- Cache/stats optional.

### 5.2 `readable-http` adapter

manifest: 

| group | fields | type |
|---|---|---|
| Readability | `readability` | boolean |
| Readability | `minArticleChars` | number 0-100000 |
| Readability | `maxArticleChars` | number 1000-5000000 |
| Readability | `failOpen` | boolean |

runtime is provided by the core: `timeoutMs`, `maxResponseBytes`, `maxBodyChars`, `maxRedirects`, `userAgent`.

Implementation:

```ts
const inner = new HttpFetchProvider({
  maxResponseBytes: runtime.maxResponseBytes,
  maxBodyChars: runtime.maxBodyChars,
  timeoutMs: runtime.timeoutMs,
  maxRedirects: runtime.maxRedirects,
  userAgent: runtime.userAgent,
})
```

Pipeline:

```text
inner.fetch(url)
  -> non-2xx: return as-is
  -> text: return as-is
  -> html and readability=true:
       html.length > maxBodyChars? -> return as-is
       JSDOM(html, { url })
       new Readability(document, { charThreshold: minArticleChars }).parse()
       textContent.length >= minArticleChars?
         -> body = { kind:'html', content: article.content } (clipped to maxArticleChars)
         -> content empty but text long enough -> { kind:'text', content: textContent }
        otherwise -> failOpen ? as-is : throw WEB_FETCH_UNREADABLE
  -> any exception -> failOpen ? as-is : throw WEB_FETCH_UNREADABLE
```

- Return clean HTML so built-in `web_fetch` turndown keeps structure.
- Add `data-dsh-readable="1"` marker so `web_research` skips second extraction.
- `linkedom` is lazy-loaded; on failure pass through as-is and warn once. **Do not use jsdom**: its `tr46` dependency calls `createRequire(...).resolve.paths`, which DSH's profile resolution hook breaks; linkedom is sufficient for Readability and installs much smaller.
- Intranet addresses are rejected by `HttpFetchProvider` SSRF protection.

### 5.3 Future fetch adapters (0.1.5 implemented jina-reader)

The same contract:

- `jina-reader`: API key + endpoint, returns Markdown; implemented in 0.1.5, see appendix H.
- `browser`: calls DSH `browser-use`, does not own a browser; optional adapter only.
- `direct-http`: no Readability, pass-through only.
- `pdf`: separate package, not mixed into core.

Adding a fetch adapter does not change `web.fetchProvider`, only `fetch.adapter`.

---

## 6. `web_research` tool and card

### 6.1 Tool arguments

| Argument | Default | Range |
|---|---|---|
| `query` | required | non-empty |
| `max_results` | `research.maxResults` | 1-max |
| `fetch_top` | `research.defaultFetchTop` | 0-maxFetch |
| `max_chars` | `research.maxCharsPerPage` | 1000-max |

No `time_range`: `ctx.web.search` request shape has no such field; time filtering goes in adapter config or query.

### 6.2 Pipeline

```ts
if (!config.research.enabled) throw new WebError('web_research is disabled', 'WEB_RESEARCH_DISABLED')
const search = await ctx.web.search({ query, maxResults }, signal)
const selected = search.sources.slice(0, fetchTop)
const fetched = await mapLimit(selected, config.research.concurrency, async (source) => {
  try {
    const res = await ctx.web.fetch({ url: source.url }, signal)
    if (res.statusCode < 200 || res.statusCode >= 300) return { ...source, content: '', error: `HTTP ${res.statusCode}`, truncated: false }
    const readable = res.body.kind === 'html'
      ? await extractReadable(res.body.content, res.url, options, { skipIfMarked: true })
      : { html: null, text: res.body.content }
    const markdown = readable.html ? turndown(readable.html) : readable.text
    const clipped = clip(markdown, maxChars)
    return { url: source.url, title: readable.title ?? source.title, content: clipped.text, truncated: res.truncated || clipped.truncated }
  } catch (error) {
    return { url: source.url, title: source.title, content: '', error: messageOf(error), truncated: false }
  }
})
```

- One failed item does not affect others.
- Total character budget is clipped in order.
- Cancellation forwards `exec.signal`.
- Dynamic enable/disable: register/unregister the tool on `loader/volatile-update`.

### 6.3 Output and card

Output contains `query`, `sources`, `fetched`, `truncated`; `presentationMeta` holds only compact data (source count, fetch successes/failures, domains, character counts), and the card replays from persisted meta.

Card:

- Running: query + "Searching...".
- Done: source count, fetch successes/failures, domain chips.
- Expanded: source list, fetched pages, failure reasons.
- External-content notice badge.
- Bad meta falls back to a one-line generic display.

---

## 7. Settings page

### 7.1 Entry

Add a separate menu in the settings dialog:

```ts
ctx.slots.inject('settings.section', () =>
  ctx.slots.register({
    name: 'settings.section',
    id: 'search-tools',
    order: 16,
    label: () => t('nav'),
    locale: NS,
  }, SettingsPage))
```

- Menu shows "Search Tools".
- The page receives the owner's `close` callback and can place a "Done" button.
- `settings.section` has no icon field; unknown ids fall back to a generic gear; functionality is unaffected.
- The plugin detail page keeps status, takeover warning, and "Go to settings"; it does not keep a second editable form.

### 7.2 Provider picker + generic renderer

Top of the page:

```text
Search backend
[ SearXNG ] [ Exa ] [ Tavily ] [ + Install adapter ]
   installed / configured / not configured
```

- The list comes from `/adapters` + the built-in registry.
- Selecting an adapter writes the draft `search.adapter`.
- Switching keeps other adapters' configs.
- An uninstalled adapter with YAML config shows "Uninstalled config" and can be deleted.
- The "Refresh adapters" button refetches manifests.

Generic renderer:

- Group by `manifest.groups`.
- Render `text/url/textarea/number/boolean/select/tags/list` from `manifest.fields`.
- Password-type inputs come only from `manifest.secretRefs`, not from normal `fields`; normal fields are not allowed to carry secrets.
- `visibleWhen` conditional display.
- `tags` supports probe suggestions.
- `list` supports add/remove/move up/move down; SearXNG instances use it.
- `secretRefs` renders password fields + credential state + save/clear.
- Unknown field types show an error and prompt to upgrade the plugin.

### 7.3 Tabs

| Tab | Content |
|---|---|
| Overview | Current adapter, availability, takeover switches, quick search/fetch tests, recent errors |
| Search | Provider picker, adapter fields, generic runtime (timeout/retry/cache/UA/proxy), test |
| Fetch | Fetch provider picker, adapter fields, generic runtime, fetch preview |
| Research | Research limits, concurrency, timeout, tool prompt preview |
| Advanced | Cache, diagnostics, YAML path, uninstalled adapter config, restore defaults, takeover warning |

### 7.4 Tests and takeover

- Instance/connection test: `POST /probe`, body with `kind`, `adapterId`, draft config, secret drafts.
- Search test: `POST /search-preview`, returns generic sources.
- Fetch preview: `POST /fetch-preview`, returns a Markdown preview.
- Takeover:
  - Search switch: after the test passes, write `web.searchProvider = 'dsh-search-tools'`.
  - Fetch switch: write `web.fetchProvider = 'dsh-search-tools-fetch'`.
  - Record the previous provider in `activation`.
  - On disabling, restore the previous; unset when empty.
- The detail page `plugins.detail.section` shows the takeover warning + "Disable takeover".
- After `plugins.bundle.activation` is enabled, guide "Go to Settings -> Search Tools".

### 7.5 Status and accessibility

- Top status: current adapter, instance/connection status, cache, recent errors.
- Empty state: when no adapter is configured, guide "Choose SearXNG -> Add instance -> Test".
- Loading: skeleton.
- Read-only: disable save when settings is overridden/unwritable.
- Conflict: keep draft + reload.
- All inputs have labels; errors use `aria-invalid` + `role=status`; support `Cmd/Ctrl+S`.
- Use only `--dsw-*` tokens; manually verify light/dark and 800px narrow screens.

---

## 8. Host routes

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/dsh-search-tools/status` | Current adapter, availability, config path, cache, credentials, recent errors |
| `GET` | `/api/dsh-search-tools/adapters` | Search/fetch manifest lists |
| `POST` | `/api/dsh-search-tools/probe` | Probe adapter with draft config/secret |
| `POST` | `/api/dsh-search-tools/search-preview` | Run one search with draft config |
| `POST` | `/api/dsh-search-tools/fetch-preview` | Fetch one URL with draft config |
| `POST` | `/api/dsh-search-tools/cache/clear` | Clear current adapter cache |

Authentication and boundaries:

- Register only after `ctx.inject(['webServer', 'connection'], ...)`; CLI profiles are unaffected.
- Every handler first calls `connection.requestRejection(req)`.
- Method/`application/json`/64 KiB limits; errors uniformly `{ code, message }`.
- Do not log request bodies; logs record only adapter id, code, host, and duration.
- `secretDrafts` allows only refs declared in the selected adapter's `manifest.secretRefs`; all other refs are rejected, so the test endpoint cannot become an arbitrary credential reader.
- Non-loopback HTTP pages show a token warning; remote must be HTTPS.
- `probe` allows intranet SearXNG explicitly configured by the user; `readable-http` `fetch-preview` is subject to DSH SSRF protection and intranet is rejected; `jina-reader` only pre-checks public targets and the Reader fetches, so it cannot be treated as connection-level SSRF protection.
- Page fetch uses `new URL('api/...', document.baseURI)`, compatible with `--public-url`.

---

## 9. Project structure, build, and release

### 9.1 Directory

```text
dsh-search-tools/
|-- package.json
|-- pnpm-lock.yaml
|-- tsconfig.json
|-- tsconfig.build.json
|-- tsconfig.client.json
|-- tsdown.config.ts
|-- vitest.config.ts
|-- cordis.patch.yml
|-- icon.svg
|-- locale/{en,zh}.json
|-- LICENSE
|-- README.md
|-- README.zh.md
|-- CHANGELOG.md
|-- SECURITY.md
|-- THIRD_PARTY_NOTICES.md
|-- tsdown.client.config.ts
|-- src/
|   |-- index.ts                 # Host apply
|   |-- config/
|   |   |-- schema.ts
|   |   |-- defaults.ts
|   |   +-- config.ts            # snapshot/validate
|   |-- adapters/
|   |   |-- types.ts             # contract
|   |   |-- registry.ts          # ctx.searchTools
|   |   |-- searxng/
|   |   |   |-- adapter.ts
|   |   |   |-- manifest.ts
|   |   |   |-- client.ts
|   |   |   |-- parse-json.ts
|   |   |   |-- parse-html.ts
|   |   |   +-- probe.ts
|   |   +-- readable-http/
|   |       |-- adapter.ts
|   |       |-- manifest.ts
|   |       +-- readability.ts
|   |-- providers/
|   |   |-- search-dispatcher.ts
|   |   +-- fetch-dispatcher.ts
|   |-- research/
|   |   |-- tool.ts
|   |   |-- pipeline.ts
|   |   +-- render.ts
|   |-- host/
|   |   |-- routes.ts
|   |   |-- diagnostics.ts
|   |   +-- status.ts
|   |-- shared/
|   |   |-- validate.ts
|   |   |-- diff.ts
|   |   |-- form.ts              # manifest form pure logic
|   |   |-- url.ts
|   |   |-- limit.ts
|   |   +-- errors.ts
|   +-- client/
|       |-- index.tsx            # settings.section / tool card
|       |-- SettingsPage.tsx
|       |-- ProviderPicker.tsx
|       |-- ManifestForm.tsx
|       |-- ResearchCard.tsx
|       |-- api.ts
|       |-- locales.ts
|       +-- styles.ts
|-- tests/
|   |-- fixtures/
|   |-- config.spec.ts
|   |-- registry.spec.ts
|   |-- dispatcher.spec.ts
|   |-- searxng-adapter.spec.ts
|   |-- fetch-adapter.spec.ts
|   |-- research-tool.spec.ts
|   |-- routes.spec.ts
|   +-- client/
|       |-- settings-page.spec.tsx
|       |-- manifest-form.spec.tsx
|       +-- research-card.spec.tsx
+-- .github/workflows/{ci,release}.yml
```

### 9.2 `package.json`

```json
{
  "name": "dsh-search-tools",
  "version": "0.1.0",
  "type": "module",
  "license": "MIT",
  "main": "./lib/index.js",
  "types": "./lib/types/index.d.ts",
  "exports": {
    ".": { "types": "./lib/types/index.d.ts", "default": "./lib/index.js" },
    "./client": { "types": "./lib/types/client/index.d.ts", "default": "./lib/client.js" },
    "./package.json": "./package.json",
    "./locale/*.json": "./locale/*.json",
    "./icon": "./icon.svg"
  },
  "files": [
    "lib",
    "cordis.patch.yml",
    "locale/*.json",
    "icon.svg",
    "README.md",
    "README.zh.md",
    "LICENSE",
    "THIRD_PARTY_NOTICES.md"
  ],
  "dsh": {
    "bundle": { "patch": "./cordis.patch.yml" },
    "client": {
      "platform": "web",
      "inject": [
        "@deepseek-ai/dsh-client-locale",
        "@deepseek-ai/dsh-client-ui-settings",
        "@deepseek-ai/dsh-client-ui-plugin-manager",
        "@deepseek-ai/dsh-client-ui-tool",
        "@deepseek-ai/dsh-api-remotes"
      ]
    }
  },
  "engines": {
    "dsh": ">=0.2.0 <0.3.0",
    "node": "^22.19.0 || >=24.0.0"
  },
  "peerDependencies": {
    "@deepseek-ai/cordis": "^4.0.1-rc.1",
    "@deepseek-ai/dsh-credentials": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-tools": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-web": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-web-fetch-http": "^0.0.1-rc.1",
    "@deepseek-ai/schemastery": "^3.18.5"
  },
  "dependencies": {
    "@joplin/turndown-plugin-gfm": "^1.0.67",
    "@mozilla/readability": "^0.6.0",
    "cheerio": "^1.1.2",
    "linkedom": "^0.18.13",
    "lru-cache": "^11.2.2",
    "normalize-url": "^8.1.0",
    "turndown": "^7.2.0",
    "undici": "^7.16.0"
  },
  "devDependencies": {
    "@deepseek-ai/cordis": "^4.0.1-rc.1",
    "@deepseek-ai/dsh-api-remotes": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-client-locale": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-client-ui-plugin-manager": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-client-ui-primitives": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-client-ui-settings": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-client-ui-slots": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-client-ui-tool": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-credentials": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-tools": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-web": "^0.0.1-rc.1",
    "@deepseek-ai/dsh-web-fetch-http": "^0.0.1-rc.1",
    "@deepseek-ai/schemastery": "^3.18.5",
    "@testing-library/react": "^16.0.0",
    "@types/node": "^22.15.0",
    "@types/react": "^18.3.0",
    "@types/turndown": "^5.0.6",
    "@vitest/coverage-v8": "^4.1.11",
    "publint": "^0.3.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "tsdown": "^0.22.2",
    "typescript": "^6.0.3",
    "vitest": "^4.1.11"
  }
}
```

Notes:

- Client type packages are devDependencies only; at runtime they are provided by the DSH platform module table.
- External adapter packages use `peerDependencies: { "dsh-search-tools": "^0.1.0" }` and inject `searchTools`.
- `engines.dsh` is constrained to `<0.3.0`; when DSH preview APIs change, run the adapter-layer tests first.
- **Version wording for the implementation skeleton**: npm `latest` is still the old `0.0.1-rc.1`, and the real 0.2.1 packages are on `next` (`0.2.1-rc.2`). The actual `package.json` uses `0.2.1-rc.2` and that is authoritative; `@deepseek-ai/dsh-invariants` has no 0.2.1-rc.2, so use `0.2.0-rc.2`.

### 9.3 Build

- Host: tsdown ESM -> `lib/index.js`; `tsc` -> `lib/types`.
- Client: `tsdown.client.config.ts` reproduces the lazy-CJS factory:
  - `format: 'cjs'`, `platform: 'browser'`
  - external: `react`, `react/jsx-runtime`, `@deepseek-ai/dsh-client-ui-primitives`, `@deepseek-ai/dsh-client-ui-slots`
  - banner: `window.__ModuleLoader__.load({ id: "dsh-search-tools", factory: (require) => {`
  - intro: `var module = { exports: {} }; var exports = module.exports;`
  - footer: `return module.exports; } });`
- CSS is injected as a string through `styles.ts`, avoiding a CSS Modules build chain.
- After build, a Node smoke test: capture the factory, execute it, confirm it exports `apply`.

### 9.4 `cordis.patch.yml`

```yaml
- insert:
    - id: dsh-search-tools
      name: dsh-search-tools
      config:
        search:
          enabled: true
          adapter: searxng
          adapters:
            searxng:
              instances: []
        fetch:
          enabled: true
          adapter: readable-http
          adapters: {}
        research:
          enabled: true
          defaultFetchTop: 3
```

- `id` must be `dsh-search-tools` (settings-page namespace).
- `name` must be the bare package name (client half mount).
- The development overlay must use the same `id`, otherwise `settings.section` cannot find the config namespace.
- Do not override the `web` row; takeover is written by the page.

### 9.5 Install and uninstall

**Main user path (no CLI)**:

1. Sidebar "Plugins" -> "Add plugin".
2. Enter `dsh-search-tools`.
3. Install -> enable.
4. Guide "Go to Settings -> Search Tools".
5. Configure -> test -> take over.

**Uninstall**:

- First disable search/fetch takeover in the settings page.
- Then uninstall.
- If you forget, built-in search reports `WEB_PROVIDER_CONFIGURED_MISSING`; reinstall and disable takeover, or manually restore `web.searchProvider` to `deepseek-official`.
- The page and detail page show a takeover warning; do not automatically write settings on dispose (to avoid HMR recursion).

---

## 10. Tests and acceptance

### 10.1 Unit tests

| Module | Cases |
|---|---|
| `registry` | register/unregister; duplicate id; contract version mismatch; manifest serializable; disposer cleanup |
| `config` | defaults; `adapters` dictionary; section volatile; snapshot |
| `validate/diff` | field validation; same as base unset; unknown fields preserved; conflict |
| `dispatcher` | adapter selection; not installed; invalid config; available; cached instance reuse; signal forwarding |
| `manifest-form` | every field type; visibleWhen; tags suggestions; list add/remove/order; unknown field type |
| `searxng-adapter` | JSON/HTML; auth; failover; round-robin; pagination; filtering; cache; probe |
| `fetch-adapter` | Readability/fallback; marker; SSRF covered by inner; failOpen; Jina public-target guard/protocol mapping/status and timeout |
| `research` | partial failure; concurrency; character budget; dynamic enable/disable |
| `routes` | auth; method; content-type; body limits; adapters/status/probe/search/fetch |
| `apply` | register dispatchers; external adapter registration; dispose |

### 10.2 Client tests

- `SettingsPage`: empty state; provider picker; switching adapter keeps old config; save ops; conflict; read-only.
- `ManifestForm`: all field types; conditional fields; list; tags; unknown types.
- `ResearchCard`: running/done/error/bad meta.
- Accessibility: label, aria, keyboard save, status announcements.

### 10.3 Extensibility-specific tests (Release Gate)

Must prove "adding an adapter does not require changing the core page":

1. Register a `fixture` search adapter in tests:
   - manifest with one `text` field;
   - `create` returns fixed sources;
   - `probe` returns fixed suggestions.
2. The settings page provider picker shows `fixture`, and fields render automatically.
3. Select `fixture`, save, and get fixed results via `/search-preview`.
4. Do not change `SettingsPage.tsx` / `config.ts` / `search-dispatcher.ts`.
5. Duplicate registration of the same id errors; contract version=2 is rejected.
6. After registering an external adapter via `ctx.searchTools.registerSearchAdapter()`, `/adapters` can see it.

### 10.4 Manual acceptance

1. Install the tarball into a clean profile; the plugin page shows it.
2. The settings dialog shows the "Search Tools" menu; open the page.
3. Select SearXNG; add a local mock instance; test; save.
4. Search test/fetch preview succeed.
5. Take over built-in `web_search`/`web_fetch`; verify in conversation.
6. `web_research` returns sources + bodies; card works.
7. `adapters.searxng` exists in YAML; `grep` finds no token.
8. Config persists after refresh/restart.
9. Switch to a test fixture adapter (dev build); page fields change without core page changes.
10. Disable takeover to restore defaults; uninstall warning is visible.

---

## 11. Milestones

| Phase | Content | Duration |
|---|---|---|
| **M0** | Client half + settings section + registry + fixture adapter + YAML save + adapters/status route | 3 days |
| M1 | Core Config/registry/dispatcher/lifecycle | 3 days |
| M2 | SearXNG adapter (manifest + client + probe + tests) | 3 days |
| M3 | Fetch adapter framework + readable-http | 2 days |
| M4 | `web_research` + card | 3 days |
| M5 | Host routes (probe/search/fetch/status/adapters/cache) | 2 days |
| M6 | Settings page: provider picker + generic form + five tabs + test/takeover/diagnostics | 6 days |
| M7 | Packaging/CI/README/Release | 3 days |
| **Total** | | **About 25 person-days / 5-6 weeks** |

M0 is a hard gate:

- In the real DSH GUI, the settings dialog shows "Search Tools".
- The page shows the fixture adapter.
- Change one field and save it to YAML.
- `/adapters` and `/status` pass authentication.
- If any item fails, stop and re-evaluate; do not fall back to "hardcode only SearXNG".

---

## 12. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Over-abstraction | Complex core code, slow development | Contract has only 4 members; v0.1.0 implements only one built-in adapter; fixture tests prove it is enough |
| Generic form not expressive enough | Some backends need custom UI | v1 field DSL covers common cases; complex OAuth/interactions can later use adapter actions or standalone settings pages |
| Uneven external adapter quality | Core dragged down | Contract version, manifest validation, error isolation, page marks source |
| No Host schema validation when saving adapter config | Hand-edited YAML can break it | Page validation + adapter `validate` + `available()` rejection; status page shows it |
| Stable provider id but adapter switch fails | Built-in search errors | Page test gate; `available()` becomes false; readable errors |
| `web.searchProvider` dangling after disable/uninstall | Built-in search errors | Detail page warning + disable takeover; README; no automatic dispose write |
| Third-party adapter package mismatches core version | Registration fails | Contract version + peer semver; logs/page notice |
| DSH preview API changes | Page/config break | `engines.dsh` + adapter layer + CI pinned baseline |
| `linkedom` parsing differences | Some pages extract incompletely | Lazy load; 2MB cap; Readability can be disabled; fixture regression |
| SearXNG theme changes | HTML fallback fails | Fixture + multiple selectors |
| Config overwritten by home patch | Page read-only | Show Host's exact message; do not pretend success |

---

## 13. Version roadmap

### v0.1.0

- Adapter contract v1 + registry + search/fetch dispatcher.
- SearXNG adapter + readable-http adapter.
- Adapter contract v1 + registry + search/fetch dispatcher.
- SearXNG adapter + readable-http adapter.
- `web_research` + card.

### v0.1.x

- New SearXNG theme fixtures.
- Windows field-test fixes.
- Adapter manifest field additions (without breaking v1).
- Page copy/performance polish.

### v0.2.0 (candidate)

- Second built-in adapter (Exa or Tavily) to validate extension cost.
- adapter actions(OAuth/device flow).
- Adapter actions (OAuth/device flow).
- Multi-adapter aggregation (composite adapter).
- Fetch cache.

### v0.3.0 (candidate)

- Browser fetch adapter (calls `browser-use`).
- Per-adapter metrics/latency/success rate.
- Standalone `dsh-search-tools-adapters` ecosystem package.

### 1.0.0

- Freeze adapter contract v1 after DSH stabilizes; before that, the contract may add fields without breaking existing adapters.

---

## 14. Decisions needed from the owner

| # | Decision | Recommendation |
|---|---|---|
| 1 | Adopt the adapter-first architecture? | **Yes**; otherwise adding a second backend requires schema/UI changes |
| 2 | Stable dispatcher id, or one id per adapter? | **Stable ids**: `dsh-search-tools` / `dsh-search-tools-fetch` |
| 3 | Should the settings page be manifest-driven? | **Yes**; adding an adapter does not change the page |
| 4 | Ship the external adapter contract in 0.1.0? | **Ship v1, marked experimental**; first serve built-ins and fixture |
| 5 | Should fetch also use the adapter framework? | **Yes**; readable-http is the first |
| 6 | Should v0.1.0 ship only SearXNG? | **Yes**; keep the architecture ready, do not build empty adapters first |
| 7 | Separate "Search Tools" menu in the settings dialog? | **Yes**; plugin detail page only handles status/warnings |
| 8 | Keep using profile `cordis.patch.yml` for YAML? | **Yes**; the page is the only editor, secrets go to credentials |

---

## Appendix A: External adapter example

```ts
import type { Context } from '@deepseek-ai/cordis'
import type { SearchAdapter, WebSearchProvider } from 'dsh-search-tools'

const exaAdapter: SearchAdapter = {
  manifest: {
    contractVersion: 1,
    id: 'exa',
    label: 'Exa',
    description: 'Exa neural/keyword search',
    order: 20,
    groups: [{ id: 'main', label: 'Connection' }],
    fields: [
      { kind: 'url', key: 'baseURL', label: 'API URL', group: 'main' },
      { kind: 'select', key: 'searchType', label: 'Search type', group: 'main', options: [
        { value: 'auto', label: 'Auto' },
        { value: 'keyword', label: 'Keyword' },
        { value: 'neural', label: 'Semantic' },
      ] },
    ],
    secretRefs: [
      { key: 'apiKey', ref: 'EXA_API_KEY', label: 'Exa API Key', group: 'main' },
    ],
    defaults: { baseURL: 'https://api.exa.ai', searchType: 'auto' },
    capabilities: { auth: ['api-key'] },
  },
  validate(config) {
    const value = config as { baseURL?: string }
    return value.baseURL?.startsWith('http')
      ? { errors: [] }
      : { errors: [{ path: 'baseURL', message: 'baseURL must be an http(s) URL' }] }
  },
  create(ctx, getConfig): WebSearchProvider {
    return {
      id: 'exa',
      available: () => true,
      async search(request, signal) {
        const config = getConfig() as { baseURL: string }
        const key = await ctx.resolveSecret('EXA_API_KEY')
        if (!key) throw new Error('EXA_API_KEY is not configured')
        // fetch Exa, map to WebSearchResult
        return { sources: [], truncated: false }
      },
    }
  },
  async probe(ctx, config) {
    const key = await ctx.resolveSecret('EXA_API_KEY')
    return { ok: key !== undefined, message: key ? 'configured' : 'missing EXA_API_KEY' }
  },
}

export const inject = ['searchTools']

export function apply(ctx: Context): void {
  ctx.effect(() => ctx.searchTools.registerSearchAdapter(exaAdapter), 'exa adapter')
}
```

---

## Appendix B: Why external adapters do not need client code

- The settings page does not load adapter React components.
- Adapters only provide a JSON-serializable manifest.
- The page draws the form with a generic field renderer; field values are written to `search.adapters.<id>`.
- Password fields are declared via `secretRefs`; the page writes to DSH credentials.
- If an adapter needs fully custom UI, v0.1.0 does not support it; it can publish its own `settings.section` in the future, but that is no longer part of the "unified settings page".

---

## Appendix C: Key references

- `packages/web/web/src/index.ts` -- `ctx.web` provider registration and selection
- `packages/web/web/src/types.ts` -- provider/request/result types
- `packages/web/web-fetch-http/src/provider.ts` -- safe HTTP fetching
- `packages/settings/settings/src/index.ts` -- Config form/YAML persistence
- `packages/boot/config-editor/src/index.ts` -- atomic write/conflicts
- `packages/client/ui-settings/src/client/config-form.ts` - `ctx.configForms`
- `packages/client/ui-settings-general/src/client/index.ts` - `settings.section`
- `packages/client/ui-plugin-manager/src/client/slot-contract.ts` - `plugins.bundle.config`
- `packages/client/ui-tool/src/client/contract/slots.ts` - `tool.call.toolview`
- `~/.dsh/profiles/web/node_modules/dsh-context` -- third-party client page instance
- [SearXNG search API](https://docs.searxng.org/dev/search_api.html)

---

## Appendix D: v2 -> v3 differences

| Item | v2 | v3 |
|---|---|---|
| Search backend | Hardcoded SearXNG Config | `search.adapter` + `adapters` dictionary |
| provider id | `searxng` | `dsh-search-tools` (stable) |
| Page fields | Handwritten SearXNG form | Manifest-driven generic form |
| Adding a backend | Change schema/UI/takeover | Add an adapter module/package |
| External extension | None | `ctx.searchTools.registerSearchAdapter()` |
| Fetch | Handwritten readable-http | Fetch adapter framework + readable-http |
| Tests | SearXNG unit tests | + fixture adapter extensibility tests |
| Duration | About 24 person-days | About 25 person-days (architecture replaces some handwritten forms) |

---

## Appendix E: 0.1.2 UI/UX revision

0.1.2 only changes settings-page presentation and information architecture; it does not change provider ids, config structure, takeover, credentials, or search/fetch/research semantics.

### E.1 Design system fixes

The 10 `--dsw-*` names referenced by the old page do not exist in DSH 0.2.1-rc.2, causing hints and errors to share a color, adapter cards to lack a focus ring, and the prompt preview to not use a monospace font. 0.1.2 uses:

- Text: `--dsw-alias-label-primary/secondary/tertiary`
- Surface: `--dsw-alias-settings-card-fill` / `--dsw-alias-bg-layer-3`
- Border: `--dsw-alias-border-l2/l4`
- Semantic: `--dsw-alias-state-error-primary` / `warn` / `success` / `business`
- Code: `--ds-font-family-code`
- Focus: `--dsw-focus-ring-width` / `--dsw-focus-ring-color`

All components share local semantic variables on `dshst-page`; writing invalid tokens directly is forbidden.

### E.2 Information architecture

- The top hero shows search, fetch, and research status; it no longer repeats a status tag beside the title.
- Five equal-width tabs: Overview / Search / Fetch / Research / Diagnostics.
- Search is split into Connection, Search behavior, and Advanced (collapsed by default); instances become sub-cards.
- Fetch is split into Extraction and Safety limits; the test preview stays on the same page.
- Research is split into Research scope, Content budget (with budget bars), Execution, and Model-facing prompt.
- The old Advanced becomes Diagnostics; it only holds runtime facts, config paths, errors, and cleanup actions.
- The bottom action bar is sticky and uses an opaque surface so long form content does not show through; leave scroll margin at the page bottom.

### E.3 Responsive and accessibility

- The page is a CSS container; two columns for fields at 520px and above, one column at 416px; instance fields are two columns only at 520px and above.
- At 416px the five tabs still stay on one line; action-bar buttons wrap instead of overflowing.
- `:focus-visible` covers adapter cards, tabs, fields, summary, instance buttons, and action-bar buttons.
- Errors/hints use different semantic tokens; errors have `role="alert"` and `aria-invalid`.
- Tests and instance actions have distinguishable accessible names; switches also show On/Off text.

### E.4 Manifest extension

`groups`, `field.group`, `field.advanced`, `field.unit`, and `secret.group` are all optional presentation metadata. External adapters without groups still render as one Configuration block; unknown groups fall back to the first group; `advanced` fields automatically enter the collapsed area. Validation and storage structure are completely unchanged.

---

## Appendix F: 0.1.3 gap closure

0.1.3 only closes gaps from the 0.1.2 audit; it does not add search/fetch capability.

### F.1 Search height

Search is internally split into Connection and Search behavior subpages; the current backend provides a compact summary and Change backend in addition to the full picker. Panel heights (excluding the global hero/tabs/actionbar):

| Content width | Connection | Search behavior | Target |
|---|---:|---:|---:|
| 564px | 772px | 928px | <= 1,000px |
| 416px | 842px | 1,194px | <= 1,400px |
| 560px controlled width | 772px | 928px | <= 1,000px |

### F.2 Fetch reader

Fetch results use DSH `CodeBlock`, supporting Copy content and Hide content / Show content; each new preview auto-expands and resets copy state. `readable-http` raw body and reader come from fetch results protected by DSH SSRF; `jina-reader` target pages are fetched by the Reader service and only pass a public-target pre-check, without the same connection-level guarantee, so a self-hosted Reader must restrict egress.

### F.3 Status and splitting

- Conflict: when the form refuses to save, show both a separate warning notice and the actionbar status.
- Credentials: write/clear failures show field-level `role="alert"` errors and `aria-invalid`, cleared when the user re-enters.
- Components: `SettingsPage.tsx` keeps state and orchestration; the five tabs, AdapterPicker, TestConsole, ResearchBudget, ResearchPrompt, SettingRows, and Feedback are split into separate files; the main file is 691 lines.
- Action bar: reserve 104px at the page bottom, covering the 54px actionbar at 564px and 83px at 416px.

### F.4 Evidence

560px uses a controlled container width; failure/read-only/conflict/credential errors are covered by component tests; real GUI covers the success state, reader, focus, and 564/416 layouts. Controlled 560px was not treated as physical-device verification.

---

## Appendix G: 0.1.4 config contract and search/fetch correctness

0.1.4 adds no adapter; it only fixes existing paths and the config contract; stable provider ids, SSRF boundaries, and the
manifest-driven settings-page structure remain unchanged.

### G.1 Config contract

- Search: `userAgent` enters real requests and probe; `language` derives `accept-language`,
  `all` sends none; `deadlineMs` uses a shared signal across instances, retries, pagination, and backoff;
  `cacheTtlMs=0` and `cacheMaxEntries=0` both disable cache; the cache key includes `auth.type`,
  `proxy`, and `userAgent`; `proxy` is also used for probe.
- Fetch: all numeric/boolean/UA fields are validated in host `validate()`; `maxArticleChars`
  is the body text cap, and `maxArticleChars <= maxBodyChars` is enforced; `readable-http`
  exports a real probe.
- Research: `timeoutMs` enters both tool declaration timeout and internal signal; fetch budget is reserved before request/extraction;
  current fetch adapter `maxBodyChars`/`minArticleChars` are read; Markdown
  titles/snippets/links are escaped.
- Status: `/status` `fetch.available` and `research.registered` come from real runtime;
  Fetch chip and Diagnostics use these two fields.

### G.2 Search resilience

- Pagination `Promise.allSettled`: successful pages merged, failed pages go into `notes`, error only when all fail.
- `format=auto`: on JSON 403/415/406 or parse failure, fall back to HTML on the same instance; 401 remains an auth error.
- probe: when `/config` is 404 or non-JSON, probe once with `/search` JSON; HTML-only 200
  reports `json=false, html=true`.
- Results: per-item titles/snippets and whole answers have safety caps; duplicate URLs keep the longer title/snippet.

### G.3 Fetch body

`ReadableExtraction` returns `truncated`, `textChars`, `htmlChars`; `truncated` is
  decided by the extractor using text semantics. HTML truncation prefers block-level nodes, falling back to plain text when safe truncation is impossible,
  ensuring no half-cut tags. The cross-field relationship between `maxArticleChars` and `maxBodyChars` is rejected on save by
`validateReadableHttpConfig`.

### G.4 Research budget and timeout

`runResearch` reserves each page's worst-case budget before starting concurrent workers; pages with zero budget no longer
  start fetching; when `timeoutMs` expires it aborts search/fetch and returns `WEB_RESEARCH_TIMEOUT`.
When `research.timeoutMs` changes, `index.ts` re-registers `web_research`, making the declared timeout
match the config.

### G.5 Test boundary

New host contract tests cover UA/parameters, partial pagination, format/probe fallback, deadline/abort,
cache TTL/key, fetch transport limits/probe, fail-open/closed, research timeout/budget/
concurrency, Markdown escaping, and status truth. Real DSH GUI re-verified the 0.1.4 version, five tabs,
fetch availability, research registration, fetch probe, numeric validation failure state, prompt copy,
search request headers, and 700/560 layout; physical devices, screen readers, and non-Chromium engines remain uncovered.

---

## Appendix H: 0.1.5 Jina Reader aggressive fetch backend

0.1.5 adds a second fetch adapter, but **does not change** the default `readable-http`, stable provider
id `dsh-search-tools-fetch`, `web_fetch` argument schema, or DSH permission model. Jina is
explicit opt-in: it takes effect only after the user selects it on the Fetch page.

### H.1 Why Jina

`readable-http` does not execute JS, cannot read PDF/Office, and has no selectors/iframe/Shadow DOM.
Jina Reader renders server-side with `X-Engine: browser`, returns Markdown/HTML, and supports
`X-Target-Selector`, `X-Wait-For-Selector`, `X-Remove-Selector`, iframe, 
Shadow DOM, `X-No-Cache`, `X-Proxy`, and self-hosting. It does not log in, bypass paywalls, or solve
CAPTCHAs; those remain explicit non-goals.

### H.2 Contract

- New adapter: `src/fetch/adapters/jina-reader/` (adapter, manifest, provider,
  schema, target).
- `AdapterManifest.notice?` is a generic data-boundary notice; `browser`/`pdf` are new capabilities.
- `FetchResult` shape unchanged: Markdown/text -> `body.kind='text'`; HTML mode ->
  `body.kind='html'`. `web_research` needs no pipeline change.
- `JINA_API_KEY` goes only through DSH credentials/env, never into YAML; `endpoint`, `engine`,
  `responseMode`, timeout, size caps, selectors, and privacy switches all enter real requests.
- Public-target guard: rejects credentials in URL, non-http(s), loopback/private/link-local literals,
  and hosts whose DNS answers contain non-public addresses; common IPv4-mapped/IPv4-compatible/NAT64 are also handled.
- Error codes: `JINA_INVALID_TARGET`, `JINA_TARGET_BLOCKED`,
  `JINA_TARGET_UNRESOLVED`, `JINA_AUTH`, `JINA_RATE_LIMIT`, `JINA_HTTP`, 
  `JINA_NETWORK`, `JINA_TIMEOUT`, `JINA_BAD_RESPONSE`, 
  `JINA_RESPONSE_TOO_LARGE`.
- Host `fetch-preview`/fetch `probe` signal scales with draft `timeoutMs`: base
  30s/30s, plus 5s, capped at 190s; `web_fetch`'s 30s tool timeout is still a DSH-side limit.

### H.3 Security boundary

Hosted Jina sends the target URL to the Reader service and may cache it; only a self-hosted Reader keeps
  pages local. The target guard is best-effort: the Reader re-resolves DNS and may follow target-page
  redirects/browser navigation; this plugin cannot pin connections like `HttpFetchProvider`; a
  self-hosted Reader's egress must be restricted separately. Jina's manifest `notice`, README,
  SECURITY, and settings-page warning all make this explicit; the default remains `readable-http`.

### H.4 Test boundary

Jina contract tests use a fake Reader to verify: request method/body/all headers, API key read and
  isolation, target 404, 401/429/5xx, timeout/abort, body truncation, response byte cap, bad JSON,
  probe, public-target guard, settings-page notice/validation/key write, defaults, host timeout.
Real DSH GUI uses a local fake Reader to verify end-to-end; hosted `r.jina.ai` anonymous 401
  only proves reachability and error mapping; the real key/self-hosted success path must be re-verified in a profile with the right conditions.
