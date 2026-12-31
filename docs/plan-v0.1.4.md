# dsh-search-tools v0.1.4 iteration plan

> Status: **published (2026-10-23); npm 0.1.4 and GitHub Release v0.1.4 are both live.**
>
> Baseline: `be2f1c2` (0.1.3, 2026-10-23)
>
> Goal: first make every configuration item truly effective, then improve search and fetch reliability, body correctness, and observability.
>
> Non-goals: no second search adapter (Exa/Tavily/Brave), no browser fetching, no fetch cache, and no change to stable provider ids.

## 1. Conclusion first

The 0.1.3 code, tests, and release pipeline build cleanly, but the configuration contract has three classes of problems:

1. **Completely ineffective**: `search.userAgent`, `research.timeoutMs`.
2. **Partially effective**: `search.deadlineMs`, `search.proxy`, `search.cacheTtlMs`, `fetch.maxArticleChars`.
3. **Capability declaration inconsistent with implementation**: the `readable-http` manifest declares `probe`, but `FetchAdapter.probe` does not exist, so the `/probe` fetch branch always returns `FETCH_PROBE_UNSUPPORTED`.

So the first priority for 0.1.4 is not new features but wiring "every value editable in the settings panel" to a real path and proving it with tests. Search resilience and fetch body quality come second.

## 2. Baseline evidence

| Item | Result |
|---|---|
| tracked files | 115; source, tests, docs, config, locale, and workflow all read file by file (except the dependency lockfile) |
| source | 62 files under `src/`; Host/Client/Shared/Research/Search/Fetch all covered |
| tests | 13 files, 73 tests; `pnpm test` passes |
| typecheck | `pnpm typecheck` passes |
| working tree | clean, HEAD `be2f1c2` |
| design doc | 1709 lines, read fully in two parts; several stale descriptions relative to the implementation |

## 3. Execution constraints

- **Architecture**: keep adapter-first and stable provider ids (`dsh-search-tools` / `dsh-search-tools-fetch`); no second registry and no bypassing the dispatcher.
- **Tech stack**: TypeScript, Cordis, DSH `0.2.1-rc.2`, React 18, Vitest; no new runtime dependencies on the Host side, and fetching still reuses `HttpFetchProvider`.
- **Compatibility boundary**: the open dictionaries `search.adapters` / `fetch.adapters` and existing YAML keys remain compatible; new status fields are only added, never changed; DSH tool names, argument schemas, and SSRF/permission boundaries are unchanged.
- **TDD Route**: `auto -> strict`. These are behavior/bugfix/shared-core/cache/probe changes; each task first adds a focused failing test, then makes the minimal implementation change; "the UI can click it" is not completion.
- **Change Necessity**: these are real runtime defects that docs or config defaults cannot fix; the minimal code boundary in adapter/client/pipeline must change.
- **Verification**: `pnpm release` + new config-contract tests + real DSH GUI critical paths; evidence goes into `docs/m0-verification.md` and the 0.1.4 release checklist.

## 4. Current paths

### 4.1 Search

```text
DSH ctx.web.search
  -> SearchDispatcher
  -> SearxngRuntime.search
  -> order instances
  -> authHeaders
  -> requestPage (pages, concurrent)
  -> parse JSON / HTML
  -> mergePages
  -> LRU cache
```

Key files:

- `src/search/adapters/searxng/client.ts`
- `src/search/adapters/searxng/parse-json.ts`
- `src/search/adapters/searxng/parse-html.ts`
- `src/search/adapters/searxng/schema.ts`
- `src/search/adapters/searxng/manifest.ts`

### 4.2 Fetch

```text
DSH ctx.web.fetch
  -> FetchDispatcher
  -> ReadableHttpRuntime.fetch
  -> HttpFetchProvider (DSH safe HTTP)
  -> extractReadable (linkedom + Readability)
  -> FetchResult
```

Key files:

- `src/fetch/adapters/readable-http/provider.ts`
- `src/fetch/adapters/readable-http/readability.ts`
- `src/fetch/adapters/readable-http/schema.ts`
- `src/fetch/adapters/readable-http/manifest.ts`

### 4.3 Research

```text
web_research tool
  -> runResearch
  -> ctx.web.search
  -> ctx.web.fetch (mapLimit)
  -> extractReadable / turndown / clip
  -> total budget clip
  -> render Markdown + presentation meta
```

## 5. Configuration usage audit

Counting scope: `search` 22 items, `fetch` 10 items, `research` 8 items, `activation` 2 items, 42 total.
"Completely effective" means the config reaches a real request or real behavior; "partially effective" means a path exists but semantics are incomplete; "ineffective" means it is only accepted by schema/form.

### 5.1 Search (22)

| Field | Verdict | Evidence / issue |
|---|---|---|
| `enabled` | complete | `available()` and `search()` in `client.ts` |
| `instances` | complete | `enabledInstances()`, `order()`, cache key |
| `engines` | complete | `engines` argument of `requestPage()` |
| `categories` | complete | `categories` argument of `requestPage()` |
| `language` | complete | `language` argument of `requestPage()` |
| `safesearch` | complete | `safesearch` argument of `requestPage()` |
| `timeRange` | complete | `time_range` argument of `requestPage()` |
| `pages` | complete | `Promise.all` requests 1..pages; no partial-success degradation |
| `maxResults` | complete | `limit` calculation |
| `strategy` | complete | `order()` |
| `method` | complete | GET/POST initialization |
| `format` | complete | JSON/HTML choice; `auto` requests JSON only and falls back based on the response |
| `auth.type` | complete | `authHeaders()`; but the cache key does not include auth |
| `requestTimeoutMs` | complete | `AbortSignal.timeout` on each page request |
| `deadlineMs` | partial | remaining is computed per instance only; retries/backoff/multiple pages can exceed it |
| `retries` | complete | retry loop |
| `cacheTtlMs` | partial | LRU `ttl`; `0` does not disable caching, and `ttl: 0` in lru-cache means infinite |
| `cacheMaxEntries` | complete | LRU `max`; `0` disables |
| `userAgent` | **ineffective** | `requestPage()` sets only auth + accept, no UA |
| `proxy` | partial | search requests use ProxyAgent; probe does not |
| `includeDomains` | complete | filtered before JSON/HTML parsing |
| `excludeDomains` | complete | filtered before JSON/HTML parsing |

### 5.2 Fetch (10)

| Field | Verdict | Evidence / issue |
|---|---|---|
| `enabled` | complete | `available()` / `fetch()` |
| `readability` | complete | conditional branch in `fetch()` |
| `minArticleChars` | complete | Readability `charThreshold` + text length check |
| `maxArticleChars` | partial | used to truncate HTML, but `truncated` compares raw HTML length; may false-positive when the body is not truncated |
| `maxResponseBytes` | complete | `HttpFetchProvider` limit |
| `maxBodyChars` | complete | `HttpFetchProvider` and pre-extraction check |
| `timeoutMs` | complete | `HttpFetchProvider` limit |
| `maxRedirects` | complete | `HttpFetchProvider` limit |
| `userAgent` | complete | `HttpFetchProvider` limit |
| `failOpen` | complete | fall back to the original result on extraction failure/exception |

### 5.3 Research (8)

| Field | Verdict | Evidence / issue |
|---|---|---|
| `enabled` | complete | dynamic tool registration + pipeline rejection |
| `maxResults` | complete | argument clamp, search maxResults, sources slice |
| `maxFetch` | complete | upper bound for `fetch_top` |
| `defaultFetchTop` | complete | `fetch_top` default |
| `maxCharsPerPage` | complete | `max_chars` upper bound, Readability, prompt |
| `maxTotalChars` | complete | multi-page total budget clipping |
| `concurrency` | complete | `mapLimit` |
| `timeoutMs` | **ineffective** | appears only in the prompt preview; tool registration fixes `120000` and the pipeline does not read the value |

### 5.4 Takeover (2)

| Field | Verdict | Evidence |
|---|---|---|
| `previousSearchProvider` | complete | `SettingsPage.setProvider()`, `TakeoverWarning` |
| `previousFetchProvider` | complete | same as above |

### 5.5 Capability declarations

| Declaration | Reality |
|---|---|
| `searxng` capabilities include `probe` | `probe` exists, but it only requests `/config`; the comment says it falls back to one search, which it actually does not |
| `readable-http` capabilities include `probe` | `ReadableHttpRuntime` has `probe()`, but `readableHttpAdapter` does not export `probe`; `FetchDispatcher.probe()` therefore always returns unsupported |
| `search.preview` uses the draft config | yes; but the route fixes `maxResults: 10`, not the draft's `maxResults` (the adapter clamps again from config) |
| `/status` `fetch.enabled` / `registered` | hardcoded `true`; `research.registered` is also hardcoded `true` |
| `probeFetch` in `client/api.ts` | exported, but the page never calls it |

## 6. Problems to fix (by priority)

### P0: Config contract and status truth

1. **Search UA**: `requestPage()` and `probeSearxng()` use `config.userAgent`; also add `accept-language` (derived from `language`; `all` sends none).
2. **Research timeout**: make `research.timeoutMs` actually constrain one `web_research`; do not change only the prompt.
3. **Fetch probe**: either export `readableHttpAdapter.probe` and make `FetchDispatcher` pass through, or remove the capability; implementing it is preferred.
4. **Cache TTL 0**: `cacheFor()` disables caching when `cacheTtlMs <= 0 || cacheMaxEntries <= 0`; update README.
5. **Strict deadline**: one search shares a deadline signal; `requestTimeoutMs` takes `min(requestTimeoutMs, remaining)`; backoff sleeps are also bounded by deadline/abort; `Retry-After` never exceeds remaining.
6. **Status truth**: `/status` `fetch.available` and `research.registered` reflect real runtime state; the settings page fetch chip uses `fetch.available`.
7. **Validation completion**: all numeric fields and cross-field ranges of built-in adapters are checked in host `validate()`, not silently clamped in normalize; `Field` min/max are no longer just HTML attributes.

### P1: Search resilience

1. **Pagination partial success**: `Promise.allSettled` merges successful pages; error only when all fail; failed pages go into notes.
2. **Real `format=auto` fallback**: when a JSON request hits 403/415/406 or JSON parsing fails, retry once on the same instance with `format=html`; 401 still counts as auth failure so auth problems are not misread as format problems.
3. **Probe fallback**: when `/config` is non-JSON or 404, probe with one `format=json` search; HTML 200 counts as reachable but JSON disabled; the result returns actual `json`/`html` capability.
4. **Cache key**: include `auth.type`, `proxy`, `userAgent`; credential rotation still recommends clearing the cache (do not write secrets into the key).
5. **Result quality**: merge duplicate URLs with the longer snippet / more complete title; set safe caps on `content` and individual snippets so one search does not blow up model context.
6. **Cancellation semantics**: no retry/backoff after abort; `sleep()` cleans up abort listeners.

### P1: Fetch body correctness

1. **`truncated` semantics**: returned by the extractor as "was it truncated", no longer inferred from raw HTML length.
2. **Safe truncation**: do not `slice()` in the middle of HTML; truncate at block-level nodes first, and fall back to plain text when safe truncation is impossible. Ensure returned HTML is still valid structure.
3. **`maxArticleChars` meaning**: make clear it is the body text character cap, not the HTML byte/character cap; set a separate safety cap for the HTML itself (a fixed multiple of `maxArticleChars`, no new user config).
4. **Real fetch probe**: `readableHttpAdapter.probe()` goes through `fetch()` and returns HTTP status, body kind, and readability; the page can use it when needed.
5. **Dedupe/cleanup**: delete unused `alreadyReadable`/`startedAt`/`diagnosticUrl`/`adapterConfigOf`, or wire them into real paths.

### P1: Research tool

1. **Timeout**: `runResearch` uses `AbortSignal.any([exec.signal, AbortSignal.timeout(timeoutMs)])`; tool registration `timeoutMs` takes the config cap (or re-registers dynamically with config), avoiding a fixed 120s overriding user config.
2. **Budget first**: cap per-page output by remaining total budget before extraction/Markdown conversion, avoiding full processing followed by discarding.
3. **Read fetch config**: no longer hardcode `state.fetch.adapters['readable-http']`; read from the current fetch adapter, with a safe cap by default.
4. **Markdown safety**: escape `]`, newlines, etc. in titles/snippets; content is still marked as untrusted data.

### P2: Observability and docs

1. Settings Diagnostics shows `fetch.available` and `research.registered`, no longer always-true status.
2. README/README.en update: remove stale descriptions such as "research timeout not wired", "Advanced tab", and "prompt read-only"; add real semantics for UA, probe, and cache TTL 0.
3. Mark old design-doc contracts (`contractVersion`, `runtime` split, `secretDrafts`) as historical plans so future implementers do not build against old interfaces.

## 7. Task breakdown

### Task 1: Config contract and status truth

**Files**

- `src/search/adapters/searxng/schema.ts`
- `src/search/adapters/searxng/manifest.ts`
- `src/fetch/adapters/readable-http/schema.ts`
- `src/host/routes.ts`
- `src/core/types.ts`
- `src/client/tabs/OverviewTab.tsx`
- `src/client/SettingsPage.tsx`
- `tests/config.spec.ts`
- `tests/status.spec.ts` (new)

**Changes**

- Complete all numeric range and cross-field validation.
- Fix `/status` `fetch.available` and `research.registered`; keep existing fields compatible.
- The page fetch status uses real availability.
- `Field` numeric inputs show validation errors on blur instead of silently accepting.

**Verification**

- New `status.spec.ts`: status is false when readable-http is disabled and research is off.
- `config.spec.ts`: every numeric field out of range returns an issue; no longer depends on clamp.

### Task 2: Search requests and cache

**Files**

- `src/search/adapters/searxng/client.ts`
- `src/search/adapters/searxng/schema.ts`
- `tests/search-request.spec.ts` (new)
- `tests/cache.spec.ts` (new)

**Changes**

- UA/accept-language enter requests and probe.
- Shared deadline; no retry after abort; `Retry-After` bounded by remaining.
- `Promise.allSettled` merges pages.
- `format=auto` HTML fallback.
- `probe` `/search` fallback.
- Cache key includes auth.type/proxy/userAgent; TTL 0 disables; cache hits do not return mutable references (optional deep copy).
- Safe caps on result content/snippet.

**Verification**

- Fake fetch captures headers: UA, auth, accept-language.
- Check query params: engines/categories/language/safesearch/timeRange/pageno.
- Deadline: slow response + short deadline; confirm it no longer tries the next instance.
- Abort: no retry and no sleep after cancellation.
- Pagination: one failed page and one successful page still return sources + notes.
- Format fallback: JSON 403 -> HTML 200.
- Probe: `/config` 404 -> `/search` JSON.
- Cache: TTL 0 does not cache; auth/proxy/UA changes miss.

### Task 3: Fetch body and probe

**Files**

- `src/fetch/adapters/readable-http/adapter.ts`
- `src/fetch/adapters/readable-http/provider.ts`
- `src/fetch/adapters/readable-http/readability.ts`
- `src/fetch/adapters/readable-http/manifest.ts`
- `src/fetch/adapters/readable-http/schema.ts`
- `tests/readability.spec.ts`
- `tests/fetch-probe.spec.ts` (new)

**Changes**

- Export adapter `probe`, or make `FetchDispatcher.probe` use the runtime; delete or wire `probeFetch`.
- `ReadableExtraction` adds `truncated`, `textChars`, `htmlChars`.
- Safe HTML truncation; `truncated` uses the extraction result, not raw HTML length.
- Make clear `maxArticleChars` is the text character cap; HTML uses a separate safety cap.
- Delete unused exports.

**Verification**

- Short body, long HTML: `truncated` must be false.
- Long body: returns valid HTML or plain text, `truncated` true.
- `readability=false`, `enabled=false`, `failOpen` branches.
- `/probe` fetch branch returns `ok`, no longer unsupported.

### Task 4: Research timeout and budget

**Files**

- `src/research/pipeline.ts`
- `src/research/tool.ts`
- `src/research/render.ts`
- `src/research/prompt.ts`
- `tests/research-pipeline.spec.ts`
- `tests/research-timeout.spec.ts` (new)

**Changes**

- `research.timeoutMs` enters the pipeline signal; tool registration timeout matches config.
- Budget first; read `maxBodyChars` from the current fetch adapter.
- Markdown escaping for titles/snippets.
- Prompt timeout wording matches reality.

**Verification**

- Under a short timeout fetch does not return, and the tool aborts within budget.
- `maxTotalChars` no longer fully processes before discarding (can assert by timing/call count).
- `fetch_top=0`, partial failure, concurrency cap.

### Task 5: Docs, GUI, and release

**Files**

- `README.md`, `README.en.md`
- `CHANGELOG.md`
- `docs/design-v0.1.0.md` (historical annotations)
- `docs/plan-v0.1.4.md` (this file)
- version: `package.json`, `src/host/routes.ts`, default UA, test fixtures

**Verification**

- `pnpm release`: typecheck + new tests + build + pack + publint.
- Real DSH GUI: UA observed through mock instance request headers; format fallback; fetch probe; short research timeout; fetch status chip.
- 0.1.4 release checklist + matching npm/GitHub artifact hashes.

## 8. Acceptance criteria

0.1.4 completion must satisfy all of:

1. Each of the 42 config items has test or GUI evidence that it reaches a real path; no field is "only accepted by schema".
2. `search.userAgent` and `research.timeoutMs` are no longer dead config.
3. Fetch `/probe` no longer returns unsupported; manifest capability matches reality.
4. `cacheTtlMs=0` really disables caching.
5. `deadlineMs` is not exceeded under retries, pagination, or backoff.
6. Search pagination partial success, format fallback, and probe fallback all have tests.
7. Fetch `truncated` no longer false-positives; HTML truncation does not produce broken tags.
8. `pnpm release` is all green; working tree clean; version/CHANGELOG/README consistent.
9. Real DSH GUI success state and at least one failure state re-verified; evidence recorded.
10. Stable provider ids unchanged, no new adapters, and DSH SSRF/permission boundaries unchanged.

## 9. Schedule

| Phase | Content | Estimate |
|---|---|---:|
| T1 | Config contract and status truth | 1.5-2 days |
| T2 | Search requests, cache, probe | 2-2.5 days |
| T3 | Fetch body and fetch probe | 1.5-2 days |
| T4 | Research timeout and budget | 1-1.5 days |
| T5 | GUI, docs, release | 1-1.5 days |
| Total | | **7-9 working days** |

## 10. Risks and tradeoffs

| Risk | Handling |
|---|---|
| Strict deadline makes slow instances fail earlier | Keep per-instance failover; error codes distinguish timeout/deadline; README explains |
| `format=auto` fallback adds one request | Fall back only on 403/415/406/parse failure; no infinite retry |
| Safe HTML truncation may reduce structure | Prefer block-level truncation; fall back to plain text; tests as backstop |
| `maxArticleChars` meaning changes | State "body characters" in README; keep compatible behavior during migration |
| Shorter research timeout causes some page failures | Isolate per-page errors; card shows failures; note that it can be raised |
| Cache key including UA/proxy lowers hit rate | Correctness comes first; docs explain |
| Page status changes affect existing tests | Update fixtures; keep old fields and add `fetch.available` |
| Real GUI failure states remain hard to inject | At least cover UA/format/probe/timeout; credential failures continue via component tests |

## 11. Not in this iteration

- A second search adapter (Exa/Tavily/Brave).
- Browser rendering / JS execution / login state / PDF.
- Fetch cache (evaluate in 0.2.0).
- Multi-adapter aggregation, query rewriting, semantic re-ranking.
- Fetch result metadata extension (title/byline entering `FetchResult` needs a DSH contract change).

## 12. Implementation result (2026-10-23)

T1-T4 landed as planned; T5 version, docs, build, and real GUI re-verification are complete:

- Config contract: all numeric, enum, array, and cross-field validation for search/fetch; `/status`
  `search.enabled` / `fetch.enabled` / `fetch.available` /
  `research.registered` come from real config and runtime; Fetch chip and Diagnostics
  use real state.
- Search: UA/accept-language, strict deadline, abort/retry/backoff, `Retry-After`
  bounded by remaining, pagination partial success, `auto` format fallback, probe fallback, cache key and
  TTL 0, result length caps; probe is also bounded by `requestTimeoutMs` and configured method;
  search preview uses the draft `maxResults`, no longer fixed at 10.
- Fetch: `truncated` returned by the extractor, block-level safe truncation, `maxArticleChars` text semantics,
  real `readable-http` probe, failure fallback.
- Research: `timeoutMs` enters tool declaration and internal signal, budget first, reads current fetch
  adapter limits, Markdown escaping; `defaultFetchTop > maxFetch` and
  `maxCharsPerPage > maxTotalChars` are explicitly rejected in host before execution.
- Version/gates: `0.1.4`; `pnpm typecheck`, `pnpm test` (119 tests / 19 files),
  `pnpm build` pass; real DSH GUI covers success/failure states, host config rejection, draft
  `maxResults`, format fallback, short research timeout, and 700/560 layout.
- Release: `docs/release-v0.1.4.md` records real GUI and release evidence; Release workflow
  `39914636598` succeeded, npm `0.1.4` is `latest`, and GitHub Release `v0.1.4` is published.

### 12.1 Audit gap closeout (2026-10-23 second round)

After the first implementation round, a second comparison found and closed:

- `Retry-After`: backoff previously only did exponential waiting; it now parses delta-seconds/HTTP date,
  and uses them within `deadlineMs`; new parser and integration tests.
- Host validation: `SearchDispatcher` / `FetchDispatcher` call the adapter's `validate()` before available, search,
  fetch, probe, preview; invalid live/draft configs return `SEARCH_CONFIG_INVALID` / `FETCH_CONFIG_INVALID`, no longer silent clamp.
- Research cross-field: `defaultFetchTop > maxFetch` and `maxCharsPerPage >
  maxTotalChars` return `RESEARCH_CONFIG_INVALID` before execution.
- Search preview: `/search-preview` uses the draft `config.maxResults`, no longer fixed at 10.
- Probe: search probe also applies `requestTimeoutMs` and the configured GET/POST method.
- Status: `search.enabled` / `fetch.enabled` read real adapter config.
- Tests: new `tests/host-routes.spec.ts`, raising the total to 119 / 19.
- Real GUI: host rejects invalid draft with `SEARCH_CONFIG_INVALID`; draft `maxResults: 17`
  returns 17 items; format fallback hits JSON 403 -> HTML; research tool returns
  `TOOL_TIMEOUT` at 5000ms (internal `WEB_RESEARCH_TIMEOUT` covered by unit tests).

Not-done items match section 11; real SearXNG quality, real credential/conflict injection, physical 560px,
screen readers, and non-Chromium engines remain evidence boundaries. Push and npm/GitHub release still await credentials.
