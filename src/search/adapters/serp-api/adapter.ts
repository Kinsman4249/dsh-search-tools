/** Optional REST-only SERP API adapters. No third-party client code is bundled. */

import type { AdapterContext, SearchAdapter } from '../../../core/host-types.ts'
import type { AdapterIssue, AdapterManifest, AdapterValidation, ProbeResult, SearchAdapterRuntime, SearchRequest, SearchResult, SearchSource } from '../../../core/types.ts'
import { lt } from '../../../shared/localized.ts'
import { isRecord, issue, readBoolean, readNumber, readString, result } from '../../../shared/validation.ts'

type Provider = 'serpapi' | 'searchapi'

interface SerpConfig {
  enabled: boolean
  engine: string
  maxResults: number
  timeoutMs: number
}

const ENGINES = ['google', 'baidu', 'yandex', 'bing', 'duckduckgo', 'naver', 'yahoo'] as const

const PROVIDERS: Record<Provider, {
  endpoint: string
  secretRef: string
  label: ReturnType<typeof lt>
  description: ReturnType<typeof lt>
}> = {
  serpapi: {
    endpoint: 'https://serpapi.com/search.json',
    secretRef: 'SERPAPI_API_KEY',
    label: lt('SerpApi', 'SerpApi'),
    description: lt('Hosted SERP API for Google, Baidu, Yandex, and other engines. Queries leave this machine to SerpApi.', '托管 SERP API，支持 Google、百度、Yandex 等。查询会离开本机发送到 SerpApi。'),
  },
  searchapi: {
    endpoint: 'https://www.searchapi.io/api/v1/search',
    secretRef: 'SEARCHAPI_API_KEY',
    label: lt('SearchApi.io', 'SearchApi.io'),
    description: lt('Hosted SERP API for Google, Baidu, Yandex, Bing, DuckDuckGo, Naver, and Yahoo. Queries leave this machine to SearchApi.io.', '托管 SERP API，支持 Google、百度、Yandex、Bing、DuckDuckGo、Naver、Yahoo。查询会离开本机发送到 SearchApi.io。'),
  },
}

const DEFAULT_CONFIG: SerpConfig = { enabled: true, engine: 'google', maxResults: 8, timeoutMs: 20_000 }

function normalize(raw: unknown): SerpConfig {
  const value = isRecord(raw) ? raw : {}
  return {
    enabled: readBoolean(value.enabled, DEFAULT_CONFIG.enabled),
    engine: ENGINES.includes(readString(value.engine, DEFAULT_CONFIG.engine) as typeof ENGINES[number]) ? readString(value.engine, DEFAULT_CONFIG.engine) : DEFAULT_CONFIG.engine,
    maxResults: Math.min(20, Math.max(1, Math.round(readNumber(value.maxResults, DEFAULT_CONFIG.maxResults)))),
    timeoutMs: Math.min(60_000, Math.max(1_000, Math.round(readNumber(value.timeoutMs, DEFAULT_CONFIG.timeoutMs)))),
  }
}

function validate(raw: unknown): AdapterValidation {
  const value = isRecord(raw) ? raw : {}
  const issues: AdapterIssue[] = []
  if (value.enabled !== undefined && typeof value.enabled !== 'boolean') issues.push(issue('enabled', 'enabled must be a boolean', 'field.boolean', { label: 'Enabled' }))
  if (value.engine !== undefined && !ENGINES.includes(readString(value.engine, '') as typeof ENGINES[number])) issues.push(issue('engine', 'unsupported engine', 'field.option', { label: 'Engine' }))
  return result(issues)
}

function manifestFor(provider: Provider): AdapterManifest {
  const meta = PROVIDERS[provider]
  return {
    kind: 'search',
    id: provider,
    privacy: 'non-private',
    label: meta.label,
    description: meta.description,
    notice: lt('Hosted third-party search. Use only after the user approves fan-out; API keys are stored in DSH credentials.', '托管第三方搜索。仅在用户同意 fan-out 后使用；API Key 保存在 DSH 凭据中。'),
    groups: [
      { id: 'connection', label: lt('Connection', '连接') },
      { id: 'behavior', label: lt('Behavior', '行为') },
    ],
    fields: [
      { kind: 'boolean', key: 'enabled', label: lt('Enable adapter', '启用适配器'), default: true, group: 'connection' },
      {
        kind: 'select',
        key: 'engine',
        label: lt('Engine', '搜索引擎'),
        default: DEFAULT_CONFIG.engine,
        group: 'connection',
        options: ENGINES.map(value => ({ value, label: lt(value[0]!.toUpperCase() + value.slice(1), value) })),
      },
      { kind: 'number', key: 'maxResults', label: lt('Results', '结果数'), min: 1, max: 20, step: 1, default: DEFAULT_CONFIG.maxResults, group: 'behavior' },
      { kind: 'number', key: 'timeoutMs', label: lt('Timeout', '超时'), min: 1_000, max: 60_000, step: 500, default: DEFAULT_CONFIG.timeoutMs, unit: 'ms', group: 'behavior' },
    ],
    defaults: DEFAULT_CONFIG as unknown as Record<string, never>,
    secretRefs: [{ key: 'apiKey', ref: meta.secretRef, label: lt('API key', 'API Key'), description: lt('Stored in DSH credentials, never YAML.', '保存在 DSH 凭据中，不写入 YAML。') }],
    capabilities: ['json', 'probe'],
  }
}

class SerpRuntime implements SearchAdapterRuntime {
  constructor(private readonly ctx: AdapterContext, private readonly getConfig: () => SerpConfig, private readonly provider: Provider) {}

  available(): boolean {
    return this.getConfig().enabled
  }

  async search(request: SearchRequest, signal?: AbortSignal): Promise<SearchResult> {
    const config = this.getConfig()
    if (!config.enabled) return { sources: [], truncated: false, notes: [`${this.provider} is disabled.`] }
    const meta = PROVIDERS[this.provider]
    const credential = await this.ctx.getCredentials()?.resolve(meta.secretRef)
    if (credential === undefined || credential.value.length === 0) throw new Error(`${meta.secretRef} is not configured.`)
    const url = new URL(meta.endpoint)
    url.searchParams.set('engine', config.engine)
    url.searchParams.set('q', request.query)
    url.searchParams.set('num', String(request.maxResults ?? config.maxResults))
    url.searchParams.set('api_key', credential.value)
    const response = await this.ctx.fetch(url.toString(), {
      signal: AbortSignal.any([signal ?? new AbortController().signal, AbortSignal.timeout(config.timeoutMs)]),
      headers: { accept: 'application/json', 'user-agent': 'dsh-search-tools/0.1.11' },
    })
    if (!response.ok) throw new Error(`${this.provider} HTTP ${response.status}`)
    const data = await response.json() as { organic_results?: Array<{ link?: string; url?: string; title?: string; snippet?: string; date?: string }>; results?: Array<{ link?: string; url?: string; title?: string; snippet?: string; date?: string }>; error?: string }
    if (typeof data.error === 'string') throw new Error(data.error)
    const raw = data.organic_results ?? data.results ?? []
    const sources: SearchSource[] = raw.flatMap(item => {
      const target = item.link ?? item.url
      if (typeof target !== 'string' || target.length === 0) return []
      return [{
        url: target,
        ...(typeof item.title === 'string' ? { title: item.title } : {}),
        ...(typeof item.snippet === 'string' ? { snippet: item.snippet } : {}),
        ...(typeof item.date === 'string' ? { publishedAt: item.date } : {}),
      }]
    })
    return { sources: sources.slice(0, request.maxResults ?? config.maxResults), truncated: sources.length > (request.maxResults ?? config.maxResults), notes: [`${this.provider} engine ${config.engine}`] }
  }

  async probe(signal?: AbortSignal): Promise<ProbeResult> {
    const config = this.getConfig()
    const meta = PROVIDERS[this.provider]
    const credential = await this.ctx.getCredentials()?.resolve(meta.secretRef)
    if (credential === undefined) return { ok: false, latencyMs: 0, message: `${meta.secretRef} is not configured.` }
    try {
      await this.search({ query: 'example', maxResults: 1 }, signal)
      return { ok: true, latencyMs: 0, version: this.provider, message: `engine ${config.engine}` }
    } catch (error) {
      return { ok: false, latencyMs: 0, message: error instanceof Error ? error.message : String(error) }
    }
  }
}

function adapterFor(provider: Provider): SearchAdapter {
  return {
    manifest: manifestFor(provider),
    validate,
    create(ctx, getConfig) {
      return new SerpRuntime(ctx, () => normalize(getConfig()), provider)
    },
    probe(ctx, config, signal) {
      return new SerpRuntime(ctx, () => normalize(config), provider).probe(signal)
    },
  }
}

export const serpapiAdapter: SearchAdapter = adapterFor('serpapi')
export const searchapiAdapter: SearchAdapter = adapterFor('searchapi')
