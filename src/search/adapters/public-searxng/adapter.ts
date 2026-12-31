/** Wide-net public SearXNG pool with privacy-signal ranking and cooldowns. */

import type { AdapterContext, SearchAdapter } from '../../../core/host-types.ts'
import type { ProbeResult, SearchAdapterRuntime, SearchRequest, SearchResult, SearchSource } from '../../../core/types.ts'
import { normalizePublicSearxngConfig, validatePublicSearxngConfig, type PublicSearxngConfig } from './schema.ts'
import { publicSearxngManifest } from './manifest.ts'

interface InstanceEntry {
  url?: string
  analytics?: boolean
  comments?: string[]
  http?: { status_code?: number; grade?: string }
  tls?: { grade?: string }
  network_type?: string
  uptime?: { day?: number; week?: number; month?: number; year?: number } | number
  timing?: { search?: { success_percentage?: number; working_engines?: number } }
  version?: string
  git_url?: string
  html?: { resources?: Record<string, Record<string, unknown>> }
}

interface Feed {
  instances?: Record<string, InstanceEntry>
}

interface PoolInstance {
  url: string
  score: number
  privacyNote: string
}

const TRACKER_HINTS = /google-analytics|googletagmanager|doubleclick|facebook|hotjar|segment|mixpanel|matomo|plausible|umami|clarity/i

function normalizeBase(url: string): string | undefined {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return undefined
    return `${parsed.origin}/`
  } catch {
    return undefined
  }
}

/** Transparent score used for ordering. Privacy-policy signals are preferences, not proof. */
export function scoreInstance(entry: InstanceEntry): number {
  let score = 0
  const status = entry.http?.status_code
  const success = entry.timing?.search?.success_percentage ?? 0
  const grade = entry.http?.grade ?? entry.tls?.grade ?? ''
  if (status === 200) score += 2
  if (grade.startsWith('A')) score += 3
  if (success >= 90) score += 4
  else if (success >= 70) score += 3
  else if (success >= 40) score += 2
  else score += 1
  if (entry.analytics === false) score += 3
  else if (entry.analytics === true) score -= 2
  const resources = entry.html?.resources ?? {}
  const resourceText = JSON.stringify(resources)
  if (!TRACKER_HINTS.test(resourceText)) score += 2
  if (typeof entry.git_url === 'string' && entry.git_url.includes('searxng/searxng')) score += 2
  if (entry.network_type === 'tor') score += 1
  if (typeof entry.version === 'string' && entry.version.length > 0) score += 1
  const comments = (entry.comments ?? []).join(' ')
  const privacyNote = /privacy|no logs|no-log|logging/i.test(comments) ? 'privacy claim noted (unverified)' : 'no privacy claim found'
  if (privacyNote.startsWith('privacy')) score += 1
  const uptime = typeof entry.uptime === 'number' ? entry.uptime : entry.uptime?.day ?? 0
  if (uptime >= 90) score += 1
  return score
}

/** Turn the feed into a sorted, healthy pool. */
export function buildPool(feed: Feed, config: PublicSearxngConfig): PoolInstance[] {
  const excluded = new Set(config.excludeDomains.map(domain => domain.toLowerCase()))
  return Object.entries(feed.instances ?? {}).flatMap(([rawUrl, entry]) => {
    const base = normalizeBase(rawUrl)
    if (base === undefined) return []
    try {
      if (excluded.has(new URL(base).hostname.toLowerCase())) return []
    } catch {
      return []
    }
    if (entry.http?.status_code !== 200) return []
    if ((entry.timing?.search?.success_percentage ?? 0) <= 0) return []
    return [{ url: base, score: scoreInstance(entry), privacyNote: scoreInstance(entry) >= 10 ? 'privacy signals preferred (unverified)' : 'health-only preference' }]
  }).sort((a, b) => b.score - a.score || a.url.localeCompare(b.url)).slice(0, config.maxInstances)
}

class PublicSearxngRuntime implements SearchAdapterRuntime {
  private feed: Feed | undefined
  private feedAt = 0
  private cursor = 0
  private readonly cooldown = new Map<string, number>()
  private readonly pool: PoolInstance[] = []

  constructor(private readonly ctx: AdapterContext, private readonly getConfig: () => PublicSearxngConfig) {}

  available(): boolean {
    return this.getConfig().enabled
  }

  clearCache(): void {
    this.feed = undefined
    this.feedAt = 0
    this.pool.length = 0
    this.cooldown.clear()
  }

  cacheStats(): { size: number; hits: number; misses: number } {
    return { size: this.pool.length, hits: 0, misses: 0 }
  }

  private async loadPool(signal: AbortSignal): Promise<PoolInstance[]> {
    const config = this.getConfig()
    const now = this.ctx.now()
    if (this.feed !== undefined && now - this.feedAt < config.cacheTtlMs && this.pool.length > 0) return this.pool
    const response = await this.ctx.fetch(config.feedUrl, { signal, headers: { 'user-agent': 'dsh-search-tools/0.1.11' } })
    if (!response.ok) throw new Error(`feed HTTP ${response.status}`)
    this.feed = await response.json() as Feed
    this.feedAt = now
    this.pool.splice(0, this.pool.length, ...buildPool(this.feed, config))
    if (this.pool.length === 0) throw new Error('no healthy public SearXNG instances')
    return this.pool
  }

  async search(request: SearchRequest, signal?: AbortSignal): Promise<SearchResult> {
    const config = this.getConfig()
    if (!config.enabled) return { sources: [], truncated: false, notes: ['Public SearXNG pool is disabled.'] }
    const own = new AbortController()
    const onAbort = () => own.abort()
    signal?.addEventListener('abort', onAbort, { once: true })
    const notes: string[] = []
    try {
      const pool = await this.loadPool(own.signal)
      const now = this.ctx.now()
      const healthy = pool.filter(instance => (this.cooldown.get(instance.url) ?? 0) <= now)
      const attempts = healthy.slice(0, config.maxAttempts)
      if (attempts.length === 0) return { sources: [], truncated: false, notes: ['All public SearXNG instances are cooling down.'] }
      for (let i = 0; i < attempts.length; i++) {
        const instance = attempts[(this.cursor + i) % attempts.length]
        if (instance === undefined) continue
        const url = new URL('search', instance.url)
        url.searchParams.set('q', request.query)
        url.searchParams.set('format', 'json')
        url.searchParams.set('safesearch', String(config.safesearch))
        if (config.engines.length > 0) url.searchParams.set('engines', config.engines.join(','))
        try {
          const response = await this.ctx.fetch(url.toString(), {
            signal: AbortSignal.any([own.signal, AbortSignal.timeout(config.timeoutMs)]),
            headers: { 'user-agent': 'dsh-search-tools/0.1.11' },
          })
          if (response.status === 429 || response.status === 403) {
            this.cooldown.set(instance.url, now + 60_000)
            notes.push(`${instance.url}: HTTP ${response.status} (cooling down)`)
            continue
          }
          if (!response.ok) {
            notes.push(`${instance.url}: HTTP ${response.status}`)
            continue
          }
          const data = await response.json() as { results?: Array<{ url?: string; title?: string; content?: string; snippet?: string }> }
          const sources: SearchSource[] = (data.results ?? []).flatMap(item => typeof item.url === 'string' && item.url.length > 0 ? [{
            url: item.url,
            ...(typeof item.title === 'string' ? { title: item.title } : {}),
            ...(typeof item.content === 'string' ? { snippet: item.content.slice(0, 500) } : typeof item.snippet === 'string' ? { snippet: item.snippet } : {}),
          }] : [])
          if (sources.length > 0) {
            this.cursor = (this.cursor + i + 1) % attempts.length
            return { sources: sources.slice(0, request.maxResults ?? 10), truncated: sources.length > (request.maxResults ?? 10), notes }
          }
          notes.push(`${instance.url}: empty JSON result`)
        } catch (error) {
          this.cooldown.set(instance.url, now + 60_000)
          notes.push(`${instance.url}: ${error instanceof Error ? error.message : String(error)}`)
        }
      }
      return { sources: [], truncated: false, notes }
    } catch (error) {
      return { sources: [], truncated: false, notes: [error instanceof Error ? error.message : String(error)] }
    } finally {
      signal?.removeEventListener('abort', onAbort)
    }
  }

  async probe(signal?: AbortSignal): Promise<ProbeResult> {
    try {
      const pool = await this.loadPool(signal ?? AbortSignal.timeout(10_000))
      return { ok: pool.length > 0, latencyMs: 0, version: `pool:${pool.length}`, message: `${pool.length} healthy instances; top score ${pool[0]?.score ?? 0}` }
    } catch (error) {
      return { ok: false, latencyMs: 0, message: error instanceof Error ? error.message : String(error) }
    }
  }
}

export const publicSearxngAdapter: SearchAdapter = {
  manifest: publicSearxngManifest,
  validate: validatePublicSearxngConfig,
  create(ctx, getConfig) {
    return new PublicSearxngRuntime(ctx, () => normalizePublicSearxngConfig(getConfig()))
  },
  probe(ctx, config, signal) {
    return new PublicSearxngRuntime(ctx, () => normalizePublicSearxngConfig(config)).probe(signal)
  },
}
