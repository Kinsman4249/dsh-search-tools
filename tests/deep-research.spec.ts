import { afterAll, describe, expect, it } from 'vitest'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { assessResponse, isUsableResponse } from '../src/research/walls.ts'
import { planPrivateSearch, fuseSources } from '../src/research/privacy.ts'
import { OfferStore } from '../src/research/offers.ts'
import { archiveSourcesFor, collectLateralSources, extractAlternates, waybackSnapshot } from '../src/research/lateral.ts'
import { buildPool, scoreInstance } from '../src/search/adapters/public-searxng/adapter.ts'
import { checkHound, houndSearch } from '../src/research/hound.ts'
import { runResearch } from '../src/research/pipeline.ts'
import { DEFAULT_RESEARCH_CONFIG } from '../src/shared/defaults.ts'
import type { AdapterManifest, SearchResult } from '../src/core/types.ts'
import { searxngAdapter } from '../src/search/adapters/searxng/adapter.ts'
import { localDirectAdapter } from '../src/search/adapters/local-direct/adapter.ts'

const tempDirs: string[] = []
afterAll(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
})

describe('wall and dead-link classification', () => {
  it('classifies rate limits, dead links, and normal pages', () => {
    expect(assessResponse(429, '').kind).toBe('rate-limit')
    expect(assessResponse(404, '').dead).toBe(true)
    expect(assessResponse(410, '').dead).toBe(true)
    expect(assessResponse(200, '<html><body><h1>Useful page</h1><p>Real content here.</p></body></html>', 'text/html').kind).toBe('none')
    expect(isUsableResponse(200, '<html><body>ok</body></html>', 'text/html')).toBe(true)
    expect(isUsableResponse(404, 'missing')).toBe(false)
  })

  it('classifies Turnstile, reCAPTCHA, and JavaScript shells', () => {
    expect(assessResponse(200, '<html><script src="https://challenges.cloudflare.com/cdn-cgi/challenge-platform/x"></script><div class="cf-turnstile" data-sitekey="0x4AAAAAA123"></div></html>', 'text/html').kind).toBe('turnstile')
    expect(assessResponse(200, '<html><div class="g-recaptcha" data-sitekey="6Lxxxx"></div><script src="https://www.google.com/recaptcha/api.js"></script></html>', 'text/html').kind).toBe('recaptcha-v2')
    expect(assessResponse(200, '<html><div id="root"></div><script>window.__next=1</script></html>', 'text/html').kind).toBe('js-shell')
  })
})

describe('privacy tiers', () => {
  it('filters mixed adapters to private engines and refuses non-private adapters', () => {
    const mixed = planPrivateSearch(localDirectAdapter, { engines: ['duckduckgo', 'bing', 'brave'] })
    expect(mixed.config?.engines).toEqual(['duckduckgo', 'brave'])
    const privatePlan = planPrivateSearch(searxngAdapter, { instances: [] })
    expect(privatePlan.config?.instances).toEqual([])
    const fake: { manifest: AdapterManifest } = { manifest: { kind: 'search', id: 'hosted', label: 'Hosted', description: 'Hosted', fields: [], defaults: {} } }
    expect(planPrivateSearch(fake as never, {}).note).toContain('not a private source')
  })

  it('deduplicates fused sources by URL', () => {
    expect(fuseSources([
      [{ url: 'https://a.example/x', title: 'A' }],
      [{ url: 'https://a.example/x', title: 'A2' }, { url: 'https://b.example/y', title: 'B' }],
    ])).toEqual([
      { url: 'https://a.example/x', title: 'A' },
      { url: 'https://b.example/y', title: 'B' },
    ])
  })
})

describe('one-time fan-out offers', () => {
  it('requires a matching live session and consumes consent once', () => {
    let now = 1_000
    const store = new OfferStore(() => now)
    const offer = store.create('s1', { query: 'query' }, false)
    expect(store.decide(offer.id, 'other', 'allow').ok).toBe(false)
    expect(store.decide(offer.id, 's1', 'allow').ok).toBe(true)
    expect(store.decide(offer.id, 's1', 'allow').ok).toBe(false)
    expect(store.claim(offer.id, 's1').ok).toBe(true)
    expect(store.claim(offer.id, 's1').ok).toBe(false)
    store.finish(offer.id)
    expect(store.get(offer.id)?.status).toBe('done')
  })

  it('refuses an expired offer and never treats no response as consent', () => {
    let now = 0
    const store = new OfferStore(() => now)
    const offer = store.create('s1', { query: 'q' }, false)
    now += 31 * 60_000
    expect(store.decide(offer.id, 's1', 'allow').ok).toBe(false)
    expect(store.get(offer.id)?.status).toBe('refused')
  })
})

describe('lateral retrieval', () => {
  const json = (value: unknown) => new Response(JSON.stringify(value), { status: 200, headers: { 'content-type': 'application/json' } })

  it('extracts page-declared alternates and conventional variants', () => {
    const html = '<html><head><link rel="amphtml" href="/amp"><link rel="canonical" href="https://example.com/canonical"><link rel="alternate" type="application/rss+xml" href="/feed.xml"></head></html>'
    const alt = extractAlternates(html, 'https://example.com/article')
    expect(alt.amp).toContain('https://example.com/amp')
    expect(alt.canonical).toContain('https://example.com/canonical')
    expect(alt.feeds).toContain('https://example.com/feed.xml')
    expect(alt.amp).toContain('https://example.com/article?amp=1')
  })

  it('resolves Wayback and archive.today fallbacks without throwing', async () => {
    const fake = async (input: string | URL) => {
      const url = String(input)
      if (url.includes('archive.org/wayback/available')) {
        return json({ archived_snapshots: { closest: { available: true, url: 'http://web.archive.org/web/20261231/https://example.com/', timestamp: '20261231' } } })
      }
      return new Response('', { status: 500 })
    }
    const snapshot = await waybackSnapshot(fake as never, 'https://example.com/', new AbortController().signal)
    expect(snapshot?.url).toContain('https://web.archive.org/')
    const archive = await archiveSourcesFor(fake as never, 'https://example.com/', new AbortController().signal)
    expect(archive.sources.some(source => source.url.includes('archive.ph'))).toBe(true)
    expect(archive.notes).toEqual([])
  })

  it('collects GitHub, Hugging Face, Internet Archive, and scholarly sources', async () => {
    const fake = async (input: string | URL) => {
      const url = String(input)
      if (url.includes('api.github.com')) return json({ items: [{ html_url: 'https://github.com/example/dump', full_name: 'example/dump', description: 'Reddit dump' }] })
      if (url.includes('huggingface.co/api/datasets')) return json([{ id: 'example/reddit', description: 'Reddit rows' }])
      if (url.includes('datasets-server.huggingface.co/info')) return json({ dataset_info: { default: { splits: { train: {} } } } })
      if (url.includes('datasets-server.huggingface.co/search')) return json({ rows: [{ row: { text: 'A recovered Reddit thread' } }] })
      if (url.includes('archive.org/advancedsearch')) return json({ response: { docs: [{ identifier: 'stackexchange', title: 'Stack Exchange dump' }] } })
      if (url.includes('api.crossref.org')) return json({ message: { items: [{ DOI: '10.1000/test', title: ['Test paper'] }] } })
      if (url.includes('api.openalex.org')) return json({ results: [{ display_name: 'Open paper', doi: 'https://doi.org/10.1000/open', publication_year: 2024 }] })
      if (url.includes('export.arxiv.org')) return new Response('<feed><entry><id>http://arxiv.org/abs/1234</id><title>ArXiv paper</title><summary>Summary</summary></entry></feed>', { status: 200 })
      if (url.includes('europepmc')) return json({ resultList: { result: [{ id: '1', title: 'PMC paper', doi: '10.1000/pmc' }] } })
      return new Response('', { status: 404 })
    }
    const result = await collectLateralSources(fake as never, 'reddit thread', new AbortController().signal)
    expect(result.sources.some(source => source.url.includes('github.com'))).toBe(true)
    expect(result.sources.some(source => source.url.includes('huggingface.co/datasets/example/reddit'))).toBe(true)
    expect(result.sources.some(source => source.url.includes('archive.org/details'))).toBe(true)
    expect(result.sources.some(source => source.url.includes('doi.org/10.1000/test'))).toBe(true)
    expect(result.sources.some(source => source.url.includes('arxiv.org'))).toBe(true)
  })
})

describe('public SearXNG pool', () => {
  it('keeps healthy instances, scores privacy signals, and excludes broken ones', () => {
    const feed = {
      instances: {
        'https://good.example/': { http: { status_code: 200, grade: 'A+' }, timing: { search: { success_percentage: 95 } }, analytics: false, git_url: 'https://github.com/searxng/searxng', version: '2026.12', tls: { grade: 'A+' }, comments: ['privacy policy: no logs'] },
        'https://bad.example/': { http: { status_code: 200 }, timing: { search: { success_percentage: 80 } }, analytics: true },
        'https://down.example/': { http: { status_code: 503 }, timing: { search: { success_percentage: 0 } } },
        'http://insecure.example/': { http: { status_code: 200 }, timing: { search: { success_percentage: 90 } } },
      },
    }
    const pool = buildPool(feed, { enabled: true, feedUrl: 'x', maxInstances: 40, maxAttempts: 4, timeoutMs: 8000, cacheTtlMs: 1000, safesearch: 1, engines: [], excludeDomains: [] })
    expect(pool.map(item => item.url)).toEqual(['https://good.example/', 'https://bad.example/'])
    expect(scoreInstance(feed.instances['https://good.example/'])).toBeGreaterThan(scoreInstance(feed.instances['https://bad.example/']))
  })
})

describe('external Hound MCP client', () => {
  it('handshakes, checks the pinned version, and calls only smart_search', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dsh-hound-test-'))
    tempDirs.push(dir)
    const command = join(dir, 'fake-hound')
    writeFileSync(command, `#!/usr/bin/env node
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
rl.on('line', line => {
  let message;
  try { message = JSON.parse(line); } catch { return; }
  if (message.method === 'initialize') {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: message.id, result: { protocolVersion: '2024-11-05', capabilities: {}, serverInfo: { name: 'Hound', version: '12.4.1' } } }) + '\\n');
  } else if (message.method === 'tools/call') {
    const name = message.params.name;
    if (name === 'version') {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: message.id, result: { content: [{ type: 'text', text: JSON.stringify({ version: '12.4.1' }) }] } }) + '\\n');
    } else if (name === 'mcp_smart_search') {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: message.id, result: { content: [{ type: 'text', text: JSON.stringify({ results: [{ url: 'https://example.com/result', title: 'Result', snippet: 'Snippet' }], engines_used: ['google'], engine_blocked: ['yandex'] }) }] } }) + '\\n');
    }
  }
});
`)
    chmodSync(command, 0o755)
    const signal = new AbortController().signal
    expect(await checkHound(command, '12.4.1', signal)).toMatchObject({ ok: true, version: '12.4.1' })
    const search = await houndSearch('query', { engines: ['google'], command, signal })
    expect(search.result.sources).toEqual([{ url: 'https://example.com/result', title: 'Result', snippet: 'Snippet' }])
    expect(search.blockedEngines).toEqual(['yandex'])
    expect(search.usedEngines).toEqual(['google'])
  })
})

describe('Stage 1 offer behavior', () => {
  function configOf(overrides: Partial<typeof DEFAULT_RESEARCH_CONFIG> = {}) {
    return {
      search: { get: () => ({ adapter: 'searxng', adapters: {} }) },
      fetch: { get: () => ({ adapter: 'readable-http', adapters: {} }) },
      research: { get: () => ({ ...DEFAULT_RESEARCH_CONFIG, lateral: false, ...overrides }) },
      activation: { get: () => ({ previousSearchProvider: '', previousFetchProvider: '' }) },
    } as never
  }
  function runtimeOf(ctx: unknown, sources: SearchResult['sources'], offers = new OfferStore()) {
    return {
      ctx,
      config: configOf(),
      search: { preview: async () => ({ sources: [...sources], truncated: false }) },
      fetch: {},
      adapters: { getSearchAdapter: () => searxngAdapter },
      offers,
    } as never
  }
  const ctx = {
    web: {
      search: async () => ({ sources: [], truncated: false }),
      fetch: async ({ url }: { url: string }) => ({ url, statusCode: 200, body: { kind: 'text', content: 'Useful page content.' }, truncated: false }),
    },
  } as never
  const agent = { session: { id: 'session-1' } } as never

  it('returns partial private evidence and an offer without calling non-private sources', async () => {
    const value = await runResearch(ctx, configOf(), { query: 'thin' }, new AbortController().signal, runtimeOf(ctx, []), {}, agent)
    expect(value.offer?.available).toBe(true)
    expect(value.offerId).toBeDefined()
    expect(value.stage).toBe('private')
    expect(value.notes?.some(note => note.message.includes('Fan-out was offered'))).toBe(true)
  })

  it('does not offer fan-out when private results are sufficient', async () => {
    const value = await runResearch(ctx, configOf(), { query: 'good' }, new AbortController().signal, runtimeOf(ctx, [
      { url: 'https://a.example/one', title: 'One' },
      { url: 'https://b.example/two', title: 'Two' },
    ]), {}, agent)
    expect(value.offer).toBeUndefined()
    expect(value.fetched.filter(page => page.error === undefined)).toHaveLength(2)
  })
})
