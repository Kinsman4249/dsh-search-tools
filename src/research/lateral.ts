/** Targeted lateral retrieval: alternates, archives, datasets, and scholarly APIs. */

import { load } from 'cheerio'
import type { FetchLike } from '../core/host-types.ts'
import type { SearchSource } from '../core/types.ts'
import type { ResearchNote } from './types.ts'

const UA = 'dsh-search-tools/0.1.11 (+https://github.com/Kinsman4249/dsh-search-tools)'

export interface LateralProviderResult {
  sources: SearchSource[]
  notes: ResearchNote[]
}

export interface Alternates {
  amp: string[]
  print: string[]
  canonical: string[]
  feeds: string[]
  sitemaps: string[]
  oembed: string[]
  search: string[]
  metadata: string[]
}

function headers(): Record<string, string> {
  return { 'user-agent': UA, accept: 'application/json, text/html, application/xml, text/xml;q=0.9, */*;q=0.5' }
}

async function getText(fetchImpl: FetchLike, url: string, signal: AbortSignal): Promise<{ status: number; text: string }> {
  const response = await fetchImpl(url, { signal, headers: headers() })
  const text = await response.text()
  return { status: response.status, text }
}

async function getJson(fetchImpl: FetchLike, url: string, signal: AbortSignal): Promise<unknown> {
  const { status, text } = await getText(fetchImpl, url, signal)
  if (status < 200 || status >= 300) throw new Error(`HTTP ${status}`)
  return JSON.parse(text)
}

function absolute(base: string, href: string): string | undefined {
  try {
    const url = new URL(href, base)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : undefined
  } catch {
    return undefined
  }
}

/** Read page-declared alternates and common URL variants. */
export function extractAlternates(html: string, baseUrl: string): Alternates {
  const $ = load(html)
  const out: Alternates = { amp: [], print: [], canonical: [], feeds: [], sitemaps: [], oembed: [], search: [], metadata: [] }
  const push = (list: string[], href: unknown) => {
    if (typeof href !== 'string') return
    const url = absolute(baseUrl, href)
    if (url !== undefined && !list.includes(url)) list.push(url)
  }
  $('link[rel~="amphtml"]').each((_, el) => push(out.amp, $(el).attr('href')))
  $('link[rel="canonical"], link[rel~="canonical"]').each((_, el) => push(out.canonical, $(el).attr('href')))
  $('link[rel="alternate"]').each((_, el) => {
    const type = ($(el).attr('type') ?? '').toLowerCase()
    const href = $(el).attr('href')
    if (type.includes('rss') || type.includes('atom')) push(out.feeds, href)
    else if (type.includes('oembed')) push(out.oembed, href)
    else if (type.includes('sitemap')) push(out.sitemaps, href)
  })
  $('link[rel="search"]').each((_, el) => push(out.search, $(el).attr('href')))
  $('meta[property="og:url"], meta[name="twitter:url"]').each((_, el) => push(out.metadata, $(el).attr('content')))
  $('script[type="application/ld+json"]').each((_, el) => {
    const text = $(el).text()
    const match = text.match(/"(?:url|mainEntityOfPage)"\s*:\s*"([^"]+)"/)
    if (match !== null) push(out.metadata, match[1])
  })
  // Conventional variants when the page does not declare them.
  try {
    const u = new URL(baseUrl)
    if (!u.searchParams.has('amp')) out.amp.push(`${u.origin}${u.pathname}?amp=1`)
    if (!u.searchParams.has('print')) out.print.push(`${u.origin}${u.pathname}?print=1`)
    if (!out.feeds.length) out.feeds.push(`${u.origin}/feed`, `${u.origin}/rss.xml`, `${u.origin}/atom.xml`)
    if (!out.sitemaps.length) out.sitemaps.push(`${u.origin}/sitemap.xml`)
  } catch {
    // leave only declared alternates
  }
  return out
}

/** Wayback availability lookup, returning the closest snapshot URL and timestamp. */
export async function waybackSnapshot(
  fetchImpl: FetchLike,
  url: string,
  signal: AbortSignal,
): Promise<{ url: string; timestamp?: string } | undefined> {
  const endpoint = `https://archive.org/wayback/available?url=${encodeURIComponent(url)}`
  const data = await getJson(fetchImpl, endpoint, signal) as { archived_snapshots?: { closest?: { available?: boolean; url?: string; timestamp?: string } } }
  const closest = data.archived_snapshots?.closest
  if (closest?.available !== true || typeof closest.url !== 'string') return undefined
  return { url: closest.url.replace(/^http:\/\//, 'https://'), ...(closest.timestamp === undefined ? {} : { timestamp: closest.timestamp }) }
}

/** archive.today newest snapshot URL. The page may present a bot wall; Edge can solve it. */
export function archiveTodayUrl(url: string): string {
  return `https://archive.ph/newest/${url}`
}

function source(url: string, title?: string, snippet?: string, publishedAt?: string): SearchSource {
  return {
    url,
    ...(title === undefined ? {} : { title }),
    ...(snippet === undefined ? {} : { snippet }),
    ...(publishedAt === undefined ? {} : { publishedAt }),
  }
}

async function safe<T>(
  provider: string,
  run: () => Promise<T>,
  fallback: T,
  notes: ResearchNote[],
): Promise<T> {
  try {
    return await run()
  } catch (error) {
    notes.push({ kind: 'provider', provider, message: error instanceof Error ? error.message : String(error) })
    return fallback
  }
}

/** GitHub repository search for dumps and mirror repositories. */
export async function githubSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult> {
  const notes: ResearchNote[] = []
  const sources = await safe('github', async () => {
    const data = await getJson(fetchImpl, `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=5`, signal) as {
      items?: Array<{ html_url?: string; full_name?: string; description?: string | null; updated_at?: string }>
    }
    return (data.items ?? []).flatMap(item => {
      if (typeof item.html_url !== 'string') return []
      return [source(item.html_url, item.full_name, item.description ?? undefined, item.updated_at)]
    })
  }, [], notes)
  return { sources, notes }
}

/** Hugging Face dataset search for text corpora and dumps. */
export async function hfDatasetSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult> {
  const notes: ResearchNote[] = []
  const sources = await safe('huggingface', async () => {
    const data = await getJson(fetchImpl, `https://huggingface.co/api/datasets?search=${encodeURIComponent(query)}&limit=5`, signal) as Array<{ id?: string; description?: string; lastModified?: string }>
    return data.flatMap(item => typeof item.id === 'string' ? [source(`https://huggingface.co/datasets/${item.id}`, item.id, item.description, item.lastModified)] : [])
  }, [], notes)
  return { sources, notes }
}

/** Search rows in one Hugging Face dataset through the datasets-server API. */
export async function hfDatasetRows(
  fetchImpl: FetchLike,
  datasetId: string,
  query: string,
  signal: AbortSignal,
): Promise<LateralProviderResult> {
  const notes: ResearchNote[] = []
  const sources = await safe('huggingface-datasets-server', async () => {
    const info = await getJson(fetchImpl, `https://datasets-server.huggingface.co/info?dataset=${encodeURIComponent(datasetId)}`, signal) as {
      dataset_info?: Record<string, { splits?: Record<string, unknown> }>
    }
    const config = Object.keys(info.dataset_info ?? {})[0]
    const split = config === undefined ? undefined : Object.keys(info.dataset_info?.[config]?.splits ?? {})[0]
    if (config === undefined || split === undefined) return []
    const search = await getJson(
      fetchImpl,
      `https://datasets-server.huggingface.co/search?dataset=${encodeURIComponent(datasetId)}&config=${encodeURIComponent(config)}&split=${encodeURIComponent(split)}&query=${encodeURIComponent(query)}&offset=0&length=3`,
      signal,
    ) as { rows?: Array<{ row?: Record<string, unknown> }> }
    return (search.rows ?? []).flatMap((entry, index) => {
      const row = entry.row ?? {}
      const text = Object.values(row).filter(value => typeof value === 'string').join(' ').slice(0, 1_200)
      if (text.length === 0) return []
      return [source(`https://huggingface.co/datasets/${datasetId}`, `${datasetId} row ${index + 1}`, text)]
    })
  }, [], notes)
  return { sources, notes }
}

/** Internet Archive item metadata search for public text dumps and collections. */
export async function internetArchiveSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult> {
  const notes: ResearchNote[] = []
  const sources = await safe('internet-archive', async () => {
    const data = await getJson(
      fetchImpl,
      `https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=description&rows=5&output=json`,
      signal,
    ) as { response?: { docs?: Array<{ identifier?: string; title?: string; description?: string | string[] }> } }
    return (data.response?.docs ?? []).flatMap(doc => {
      if (typeof doc.identifier !== 'string') return []
      const description = Array.isArray(doc.description) ? doc.description.join(' ') : doc.description
      return [source(`https://archive.org/details/${doc.identifier}`, doc.title ?? doc.identifier, description)]
    })
  }, [], notes)
  return { sources, notes }
}

/** Crossref works search. */
export async function crossrefSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult> {
  const notes: ResearchNote[] = []
  const sources = await safe('crossref', async () => {
    const data = await getJson(fetchImpl, `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=5`, signal) as {
      message?: { items?: Array<{ DOI?: string; title?: string[]; URL?: string; published?: { 'date-parts'?: number[][] } }> }
    }
    return (data.message?.items ?? []).flatMap(item => {
      if (typeof item.DOI !== 'string') return []
      const title = item.title?.[0]
      const date = item.published?.['date-parts']?.[0]
      return [source(`https://doi.org/${item.DOI}`, title, item.URL, date === undefined ? undefined : date.join('-'))]
    })
  }, [], notes)
  return { sources, notes }
}

/** OpenAlex works search. */
export async function openAlexSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult> {
  const notes: ResearchNote[] = []
  const sources = await safe('openalex', async () => {
    const data = await getJson(fetchImpl, `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=5`, signal) as {
      results?: Array<{ id?: string; display_name?: string; doi?: string; publication_year?: number; primary_location?: { landing_page_url?: string } }>
    }
    return (data.results ?? []).flatMap(item => {
      const url = item.primary_location?.landing_page_url ?? item.doi ?? item.id
      if (typeof url !== 'string') return []
      return [source(url, item.display_name, undefined, item.publication_year === undefined ? undefined : String(item.publication_year))]
    })
  }, [], notes)
  return { sources, notes }
}

/** arXiv API search. */
export async function arxivSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult> {
  const notes: ResearchNote[] = []
  const sources = await safe('arxiv', async () => {
    const { status, text } = await getText(fetchImpl, `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&max_results=5`, signal)
    if (status < 200 || status >= 300) throw new Error(`HTTP ${status}`)
    const entries = text.split(/<entry>/i).slice(1)
    return entries.flatMap(entry => {
      const id = entry.match(/<id>\s*(https?:\/\/[^<\s]+)/i)?.[1]
      const title = entry.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, ' ').trim()
      const summary = entry.match(/<summary>([\s\S]*?)<\/summary>/i)?.[1]?.replace(/\s+/g, ' ').trim()
      const published = entry.match(/<published>\s*([^<\s]+)/i)?.[1]
      return id === undefined ? [] : [source(id, title, summary?.slice(0, 1_000), published)]
    })
  }, [], notes)
  return { sources, notes }
}

/** Europe PMC search, covering PubMed and open-access life sciences. */
export async function europePmcSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult> {
  const notes: ResearchNote[] = []
  const sources = await safe('europepmc', async () => {
    const data = await getJson(
      fetchImpl,
      `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(query)}&format=json&pageSize=5`,
      signal,
    ) as { resultList?: { result?: Array<{ id?: string; title?: string; doi?: string; firstPublicationDate?: string }> } }
    return (data.resultList?.result ?? []).flatMap(item => {
      const url = typeof item.doi === 'string' ? `https://doi.org/${item.doi}` : typeof item.id === 'string' ? `https://europepmc.org/article/MED/${item.id}` : undefined
      return url === undefined ? [] : [source(url, item.title, undefined, item.firstPublicationDate)]
    })
  }, [], notes)
  return { sources, notes }
}

/** Run the high-yield scholarly providers in parallel. */
export async function scholarlySources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult> {
  const [crossref, openalex, arxiv, pmc] = await Promise.all([
    crossrefSources(fetchImpl, query, signal),
    openAlexSources(fetchImpl, query, signal),
    arxivSources(fetchImpl, query, signal),
    europePmcSources(fetchImpl, query, signal),
  ])
  return {
    sources: [...crossref.sources, ...openalex.sources, ...arxiv.sources, ...pmc.sources],
    notes: [...crossref.notes, ...openalex.notes, ...arxiv.notes, ...pmc.notes],
  }
}

/** Run dataset and scholarly lookups for a thin or walled Stage 1 result. */
export async function collectLateralSources(
  fetchImpl: FetchLike,
  query: string,
  signal: AbortSignal,
  options: { dataset?: boolean; scholarly?: boolean } = {},
): Promise<LateralProviderResult> {
  const dataset = options.dataset !== false
  const scholarly = options.scholarly !== false
  const [github, hf, ia, scholarlyResult] = await Promise.all([
    dataset ? githubSources(fetchImpl, query, signal) : Promise.resolve({ sources: [], notes: [] }),
    dataset ? hfDatasetSources(fetchImpl, query, signal) : Promise.resolve({ sources: [], notes: [] }),
    dataset ? internetArchiveSources(fetchImpl, query, signal) : Promise.resolve({ sources: [], notes: [] }),
    scholarly ? scholarlySources(fetchImpl, query, signal) : Promise.resolve({ sources: [], notes: [] }),
  ])
  const topDataset = hf.sources[0]?.url.split('/datasets/')[1]
  const rows = topDataset === undefined ? { sources: [], notes: [] } : await hfDatasetRows(fetchImpl, topDataset, query, signal)
  return {
    sources: [...github.sources, ...hf.sources, ...rows.sources, ...ia.sources, ...scholarlyResult.sources],
    notes: [...github.notes, ...hf.notes, ...rows.notes, ...ia.notes, ...scholarlyResult.notes],
  }
}

/** Archive fallbacks for one dead or blocked URL. */
export async function archiveSourcesFor(
  fetchImpl: FetchLike,
  url: string,
  signal: AbortSignal,
  options: { wayback?: boolean } = {},
): Promise<LateralProviderResult> {
  const notes: ResearchNote[] = []
  const sources: SearchSource[] = []
  if (options.wayback !== false) {
    const snapshot = await safe('wayback', async () => await waybackSnapshot(fetchImpl, url, signal), undefined, notes)
    if (snapshot !== undefined) sources.push(source(snapshot.url, undefined, `Wayback snapshot ${snapshot.timestamp ?? ''}`.trim(), snapshot.timestamp))
  }
  sources.push(source(archiveTodayUrl(url), undefined, 'archive.today snapshot'))
  return { sources, notes }
}
