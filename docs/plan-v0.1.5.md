# dsh-search-tools v0.1.5 implementation plan: Jina Reader aggressive fetch backend

> Status: implementation complete (2026-10-23; repo gates + real DSH GUI fake Reader passed; npm 0.1.5 and GitHub Release v0.1.5 both published)
>
> Baseline: `8d37066` (main after the 0.1.4 release, 2026-10-23)
>
> Goal: add the `jina-reader` fetch adapter so DSH `web_fetch` / `web_research` can use browser rendering, PDF/Office, iframe/Shadow DOM, selectors, and a self-hosted Reader; the default remains `readable-http` and stable provider ids do not change.
>
> Non-goals: no local Playwright/Chromium, no composite fallback, no Firecrawl, no new search adapter, no login/paywall/CAPTCHA bypass, and no change to the DSH permission/approval model.

## 1. Goal

After installing 0.1.5, users can select `Jina Reader` under "Settings -> Search Tools -> Fetch", configure endpoint/API key/browser engine/selectors/privacy options, and use the same `web_fetch` / `web_research` to obtain Markdown/HTML rendered by the Reader. Invalid endpoints, private targets, missing credentials, rate limits, timeouts, and oversized responses must return distinguishable stable error codes; the default `readable-http` behavior remains compatible.

## 2. Architecture And Tech Stack

- Reuse `FetchAdapter` / `FetchDispatcher` / `ctx.searchTools`; no new registry and no new provider id.
- Add `src/fetch/adapters/jina-reader/`; the adapter owns endpoint normalization, public-target validation, requests, response mapping, and probe.
- Reader requests use `AdapterContext.fetch`, not the DSH `HttpFetchProvider`; the target URL gets a best-effort public DNS check before sending.
- `ipaddr.js` is a direct dependency for address classification; `JINA_API_KEY` is resolved only through `ctx.getCredentials()` / environment variables and is never written to YAML.
- The settings page stays manifest-driven; add generic `manifest.notice` and `browser`/`pdf` capabilities; no Jina-specific page component.
- Keep the Host/Client split: target/DNS code stays in the host; schema/manifest can live in the client bundle.

## 3. Baseline / Authority Refs

- `src/core/types.ts:138-169` capabilities and manifest.
- `src/core/types.ts:193-198` FetchAdapterRuntime.
- `src/core/dispatchers.ts:157-241` FetchDispatcher lifecycle and validation.
- `src/fetch/adapters/readable-http/{adapter,manifest,provider,schema}.ts` existing pattern.
- `src/client/components/AdapterForm.tsx:89-140` manifest-driven render entry.
- `src/client/settings-utils.ts:31-35` hardcoded built-in validators.
- `src/host/routes.ts:99-150` probe/preview fixed at 20s/30s; fetch probe needs to align with the Jina default of 25s.
- `src/client/locales.ts` bilingual UI strings.
- `README.md:432-441`, `README.en.md` existing fetch security promises must be corrected for the new adapter.
- `docs/architecture.md`, `docs/design-v0.1.0.md` extension points and security boundaries.

## 4. Compatibility Boundary

- `fetch.adapter` default remains `readable-http`; existing YAML needs no migration.
- `FetchSection.adapters` is an open dictionary; only a `jina-reader` default object is added.
- Stable provider id `dsh-search-tools-fetch` is unchanged; the `web_fetch` schema is unchanged.
- Adding `manifest.notice?` and the `browser`/`pdf` capability values are backward-compatible optional fields/union extensions; external adapters that omit them are unaffected.
- No old adapter is removed, no existing field semantics change, and DSH SSRF protection for `readable-http` is unchanged.
- `JINA_API_KEY` is a new credential ref; it never appears in config snapshots or logs.

## 5. TDD Route

- Mode: `auto`
- Decision: `strict`
- Authority: the new external-service adapter, network/security boundary, host timeout, and UI contract are contract/security changes; plan approval and the user's "full implementation" do not alone make it strict, but the auto rule chooses strict for this risk class.
- Test posture: write a focused failing test first for each behavior; RED first, then implement; finish with a full `pnpm release` regression.
- Verification: `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm pack:check`, fake Jina contract tests, real GUI (local mock Jina), live 401 explainability, and the real Jina success path recorded explicitly as uncovered network evidence when no key exists.

## 6. Change Necessity

- User-visible need: the existing `readable-http` does not execute JS, cannot read PDF/Office, and has no selectors/iframe/Shadow DOM, so it cannot satisfy "more aggressive and stronger" fetching.
- No-change / docs-config option: no; without a second fetch adapter the config options have nowhere to land, and `web_fetch` still only has static HTTP.
- Why code change: the new adapter needs request/response/security/UI/host-timeout wiring; manifest or docs alone do not produce fetch capability.
- Minimum change boundary: new adapter directory + `index.ts` registration + two optional extensions in `types.ts` + `AdapterForm` notice + `settings-utils` validator + `routes.ts` fetch timeout + defaults/version/docs/tests.
- Decision: code-change.

## 7. Ripple Signal Triage

- Canonical owner: `FetchDispatcher` remains the sole owner of the fetch provider; `SearchToolsService` remains the sole owner of the adapter registry.
- Consumers: `web_fetch`, `web_research`, the settings page `/adapters` `/probe` `/fetch-preview`, and `/status` credentials.
- Contract: the `FetchResult` shape is unchanged; Jina Markdown maps to `body.kind='text'` and HTML mode maps to `'html'`.
- Fallback: no new automatic fallback; a Jina failure returns an error and the caller retries/switches adapters. Avoid hiding remote failures.
- Retirement: do not remove `readable-http`; it is the default and the local safe-HTTP path. Jina is an explicit opt-in.
- Risk: the target URL is handed to the Reader; hosted Jina has data egress/caching, while self-hosting stays local. Manifest notice + README + SECURITY make this explicit.

## 8. Complexity Budget

- Artifact class: new adapter (5 files) + shared type/UI/routes/defaults wiring.
- Target files: 5 new, ~9 modified, 1 new dependency (`ipaddr.js`), tests 5-6 new/modified.
- Current pressure: `types.ts` small and cohesive; `AdapterForm` already manifest-driven; `routes.ts` medium.
- Projected pressure: adapter-local logic keeps Jina out of dispatcher; no new owner; `settings-utils` validator map is a small refactor.
- Budget result: within-budget.
- Planned governance: keep target validation in adapter; no new fallback; no page-specific component.

## 9. Tasks

### Task 1 - Contract and schema (RED -> GREEN)

Files:
- `src/core/types.ts`
- `src/fetch/adapters/jina-reader/schema.ts`
- `src/fetch/adapters/jina-reader/manifest.ts`
- `tests/jina-reader.spec.ts`

Steps:
1. Add failing schema/manifest tests: endpoint normalization/validation, loopback HTTP allowed, remote HTTP rejected, numeric/select/selector validation, defaults, notice, capabilities, `JINA_API_KEY` secret ref.
2. Extend `AdapterCapability` with `browser`/`pdf`; add optional `AdapterManifest.notice?: LocalizedText`.
3. Implement `normalizeJinaReaderConfig` / `validateJinaReaderConfig` with stable issue codes and no secret fields.
4. Implement manifest groups/fields/notice/secretRefs.
5. Verify focused tests and typecheck.

Acceptance: invalid remote `http://` endpoint is blocked; loopback `http://127.0.0.1:3000` allowed; selector newline rejected; defaults `timeoutMs=25000`, `engine=auto`, `responseMode=markdown`; manifest exposes browser/pdf/probe.

### Task 2 - Public-target and endpoint safety (RED -> GREEN)

Files:
- `src/fetch/adapters/jina-reader/target.ts`
- `tests/jina-reader.spec.ts`

Steps:
1. Add failing tests with an injected resolver: public target passes; private/loopback/link-local literal and resolved address fail; empty resolution fails; credentials in URL fail; `ftp:` fails; abort fails.
2. Implement `resolveJinaTarget(raw, signal, resolver)` using `node:dns/promises` + `ipaddr.js`, IPv4-mapped/IPv4-compatible and common NAT64 checks.
3. Keep DNS rebinding residual explicit in comments and docs: Jina resolves independently; this is best-effort, not a pin.
4. Verify focused tests.

Acceptance: no Jina request is made for a private target; error code `JINA_TARGET_BLOCKED`; public target returns normalized URL.

### Task 3 - Reader runtime (RED -> GREEN)

Files:
- `src/fetch/adapters/jina-reader/provider.ts`
- `src/fetch/adapters/jina-reader/adapter.ts`
- `tests/jina-reader.spec.ts`

Steps:
1. Add failing tests with a fake `AdapterContext.fetch`: capture POST endpoint/body/headers; key present/absent; engine/responseMode/selectors/iframe/shadow/no-cache/robots/proxy/locale/user-agent; JSON `data.content` (markdown), `data.html`, and `data.text` mapping; `data.warning` target 404 mapping; 401/403/429/5xx; timeout/abort; `maxBodyChars` truncation; `maxResponseBytes`; probe.
2. Implement runtime:
   - resolve config; check `enabled`.
   - resolve `JINA_API_KEY` from credentials/env; optional Bearer.
   - assert public target before request.
   - POST form `url=<target>` to normalized endpoint; `Accept: application/json`; client UA; timeout via `AbortSignal.any`; `redirect: 'error'`.
   - stream response with byte cap; parse JSON; map warning status; clip body; `truncated`.
   - map failures to stable codes; no key/secret in messages.
   - probe reuses fetch.
3. Implement adapter factory.
4. Verify focused tests.

Acceptance: one fake request can prove every header/body mapping; 401 maps `JINA_AUTH`; 429 maps `JINA_RATE_LIMIT` with bounded retry hint; a Reader-supplied `data.warning` target 404 returns `statusCode=404`; HTML/text modes read their own fields; content > `maxBodyChars` sets `truncated`; wrong JSON/missing mode field maps `JINA_BAD_RESPONSE`; private target never calls fetch.

### Task 4 - Registration and defaults (RED -> GREEN)

Files:
- `src/index.ts`
- `src/shared/defaults.ts`
- `package.json` / lockfile
- `tests/jina-reader.spec.ts`

Steps:
1. Add failing registration/default test.
2. Register `jinaReaderAdapter` via `ctx.effect`.
3. Add `jina-reader` config to `DEFAULT_FETCH_SECTION`; re-export type.
4. Add `ipaddr.js` dependency and update lockfile.
5. Verify adapter list/status includes Jina; default remains readable-http.

Acceptance: `ctx.searchTools.getFetchAdapter('jina-reader')` exists; `/adapters` contains it; `DEFAULT_STORED_CONFIG.fetch.adapter === 'readable-http'`.

### Task 5 - Settings page (RED -> GREEN)

Files:
- `src/client/settings-utils.ts`
- `src/client/components/AdapterForm.tsx`
- `tests/settings-page.spec.tsx`
- `tests/helpers/primitives.tsx` only if needed

Steps:
1. Add failing tests: Jina manifest appears; notice visible; switching to Jina loads defaults; invalid endpoint blocks save; API key writes through credentials as `JINA_API_KEY`; capability tags show.
2. Replace hardcoded built-in validator branches with a small built-in validator map (searxng/readable-http/jina-reader).
3. Render `manifest.notice` at the top of `AdapterForm` with `Notice` warning/info icon; no page-specific Jina branch.
4. Verify tests.

Acceptance: notice is programmatically visible; selecting Jina uses manifest defaults; invalid draft disables Save; secret never enters form mutation.

### Task 6 - Host route timeout (RED -> GREEN)

Files:
- `src/host/routes.ts`
- `tests/host-routes.spec.ts`
- `tests/fetch-timeouts.spec.ts`

Steps:
1. Add failing helper tests: default preview 30s; Jina 25s -> 30s; 60s -> 65s; 180s -> 185s; fetch probe 30s base; cap 190s; malformed config fallback.
2. Add failing fetch-preview test that captures a timeout-bearing signal? Use exported `fetchRouteTimeoutMs` helper for direct proof and route test for wiring.
3. Implement helper and use for fetch probe/preview; leave search route at 20s/30s.
4. Verify tests.

Acceptance: Jina 60s draft preview no longer dies at 30s; `web_fetch` 30s tool limit remains documented and unchanged.

### Task 7 - Version and docs

Files:
- `package.json`
- `src/host/routes.ts` VERSION
- `src/search/adapters/searxng/schema.ts`
- `src/fetch/adapters/readable-http/schema.ts`
- `CHANGELOG.md`
- `README.md`
- `README.en.md`
- `SECURITY.md`
- `docs/architecture.md`
- `docs/design-v0.1.0.md`
- `docs/release-v0.1.5.md`
- `docs/m0-verification.md`
- tests version expectations

Steps:
1. Update version/UA to `0.1.5`.
2. Document Jina config, self-hosting, API key, data egress/cache, 30s DSH tool limit, errors, default unchanged.
3. Fix all statements that "all fetching reuses DSH safe HTTP / does not execute JS" to be adapter-scoped.
4. Add 0.1.5 release checklist and verification placeholder/actual evidence.
5. Update architecture/design appendix.

Acceptance: `rg` finds no unqualified "no JS / safe HTTP" claim; the README default example still uses readable-http; Jina is documented as opt-in.

### Task 8 - Real GUI and release gate

Steps:
1. Build/pack local 0.1.5.
2. Launch a local fake Jina Reader endpoint; use real DSH GUI profile to select Jina, configure endpoint/key, run fetch preview/probe; verify request body/headers and result rendering.
3. Test invalid private target and invalid endpoint in GUI.
4. Test 700/560px no horizontal overflow and no console errors.
5. Run `pnpm release`; record counts, build, pack, publint.
6. Record live `r.jina.ai` anonymous 401 as external evidence; if no API key/self-hosted Reader is available, record the hosted success path as an explicit uncovered environment gap, not a pass.

Acceptance: fake Jina succeeds end-to-end through real DSH; code gate green; no unhandled chain.

## 10. Verification

- `pnpm typecheck`
- `pnpm test` (all existing + new)
- `pnpm build`
- `pnpm pack:check`
- `pnpm release`
- `git diff --check`
- real DSH GUI with fake Jina endpoint
- live `r.jina.ai` 401 mapping (anonymous) and, if credentials/self-host available, real 200
- `rg` claim audit for old global "no JS/DSH safe HTTP" language

## 11. Risks

- Hosted Jina sends target URL off-machine; accepted by user's A choice. Self-hosted endpoint keeps local.
- Jina-side DNS rebinding and redirect/browser navigation cannot be pinned; local DNS guard is best-effort and documented. Self-hosted Reader egress must be restricted.
- `X-Timeout` is a Reader wait budget, not a hard deadline; the local AbortController is the hard deadline and `X-Timeout` is sent one second shorter.
- `web_fetch` tool timeout is 30s by default; Jina 25s default fits, 60s/180s requires raising DSH `tool-web.fetchTimeoutMs`.
- Jina API semantics can drift; contract tests pin our mapping, live 401 proves reachability only.
- No real Jina key in this environment; hosted success path remains unverified unless a key/self-host is supplied. Self-hosted/fake Reader covers protocol and GUI.

## 12. Retirement / Compatibility

- No old path retired. `readable-http` remains default.
- No compatibility fallback added; failure is explicit.
- `jina-reader` can be removed later by deleting adapter + defaults + docs; stable provider id unaffected.

## 13. Task Order

1. Contract/schema
2. Target safety
3. Runtime/adapter
4. Registration/defaults/dependency
5. Settings page
6. Host timeout
7. Version/docs
8. GUI/release gate
