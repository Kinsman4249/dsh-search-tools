/** Staged private-first research pipeline with lateral recovery and fan-out. */

import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { WebFetchResult } from '@deepseek-ai/dsh-web'
import TurndownService from 'turndown'
import { gfm } from '@joplin/turndown-plugin-gfm'
import type { Config } from '../config.ts'
import { snapshot } from '../config.ts'
import type { SearchSource, JsonObject } from '../core/types.ts'
import { createAdapterContext } from '../core/dispatchers.ts'
import { extractReadable } from '../fetch/adapters/readable-http/readability.ts'
import { errorMessage, SearchToolsError } from '../shared/errors.ts'
import { redactText } from '../shared/redact.ts'
import { clip, mapLimit } from '../shared/limit.ts'
import { readNumber } from '../shared/validation.ts'
import type { ResearchRuntime } from './runtime.ts'
import type {
  ChallengeInfo, FetchedPage, ResearchArgs, ResearchGap, ResearchNote, ResearchOffer,
  ResearchRunOptions, ResearchValue,
} from './types.ts'
import { assessFetchError, assessResponse, isUsableResponse, type WallAssessment } from './walls.ts'
import { fuseSources, runPrivateSearch } from './privacy.ts'
import { archiveSourcesFor, collectLateralSources, extractAlternates } from './lateral.ts'
import { houndSearch } from './hound.ts'

export type { ResearchArgs, FetchedPage, ResearchValue } from './types.ts'

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
})
turndown.use(gfm)
turndown.addRule('removeNonVisible', {
  filter: ['script', 'style', 'noscript', 'template', 'iframe'],
  replacement: () => '',
})

const HOUND_ENGINES = ['duckduckgo', 'brave', 'mojeek', 'yahoo', 'yandex', 'startpage', 'google', 'qwant']

/** Legacy path used by direct unit tests and callers without host wiring. */
async function runLegacyResearch(
  ctx: Context,
  config: Config,
  args: ResearchArgs,
  signal: AbortSignal,
): Promise<ResearchValue> {
  const state = snapshot(config)
  validateConfig(state)
  const query = args.query.trim()
  if (query.length === 0) throw new Error('query must not be empty')
  const maxResults = clamp(finite(args.max_results, state.research.maxResults), 1, state.research.maxResults)
  const fetchTop = clamp(finite(args.fetch_top, state.research.defaultFetchTop), 0, state.research.maxFetch)
  const maxChars = clamp(finite(args.max_chars, state.research.maxCharsPerPage), 1_000, state.research.maxCharsPerPage)
  const timeoutMs = state.research.timeoutMs
  const timeout = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    timeout.abort()
  }, timeoutMs)
  timer.unref?.()
  const runSignal = AbortSignal.any([signal, timeout.signal])
  try {
    const search = await ctx.web.search({ query, maxResults }, runSignal)
    const selected = search.sources.slice(0, fetchTop)
    const pages = await fetchPages(ctx, state, selected, maxChars, runSignal, timedOut, signal)
    if (timedOut) throw timeoutError(timeoutMs)
    const fetched = applyTotalBudget(pages, state.research.maxTotalChars, search.truncated)
    return {
      query,
      sources: search.sources.slice(0, maxResults).map(source => ({ ...source })),
      fetched: fetched.pages,
      truncated: fetched.truncated,
    }
  } catch (error) {
    if (timedOut && !signal.aborted) throw timeoutError(timeoutMs)
    throw error
  } finally {
    clearTimeout(timer)
  }
}

/** Public entry. `runtime` selects the staged pipeline; absent keeps legacy behavior. */
export async function runResearch(
  ctx: Context,
  config: Config,
  args: ResearchArgs,
  signal: AbortSignal,
  runtime?: ResearchRuntime,
  options: ResearchRunOptions = {},
  agent?: Agent,
): Promise<ResearchValue> {
  if (runtime === undefined) return await runLegacyResearch(ctx, config, args, signal)
  return await runStagedResearch(ctx, config, args, signal, runtime, options, agent)
}

async function runStagedResearch(
  ctx: Context,
  config: Config,
  args: ResearchArgs,
  signal: AbortSignal,
  runtime: ResearchRuntime,
  options: ResearchRunOptions,
  agent?: Agent,
): Promise<ResearchValue> {
  const state = snapshot(config)
  validateConfig(state)
  const query = args.query.trim()
  if (query.length === 0) throw new Error('query must not be empty')
  const maxResults = clamp(finite(args.max_results, state.research.maxResults), 1, state.research.maxResults)
  const fetchTop = clamp(finite(args.fetch_top, state.research.defaultFetchTop), 0, state.research.maxFetch)
  const maxChars = clamp(finite(args.max_chars, state.research.maxCharsPerPage), 1_000, state.research.maxCharsPerPage)
  const timeoutMs = state.research.timeoutMs
  const timeout = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    timeout.abort()
  }, timeoutMs)
  timer.unref?.()
  const runSignal = AbortSignal.any([signal, timeout.signal])
  const notes: ResearchNote[] = []
  const gaps: ResearchGap[] = []
  let challenge: ChallengeInfo | undefined
  const fetchImpl = createAdapterContext(ctx).fetch
  const fetchConfig = state.fetch.adapters[state.fetch.adapter]
  const maxBodyChars = readNumber(fetchConfig?.maxBodyChars, 2_000_000)
  const minArticleChars = readNumber(fetchConfig?.minArticleChars, 200)

  try {
    if (options.mode === 'fanout') {
      return await runFanoutStage(ctx, state, args, runSignal, runtime, options, agent, notes, gaps, maxChars, maxResults, fetchTop, maxBodyChars, minArticleChars, fetchImpl)
    }

    const stageSignal = AbortSignal.any([runSignal, AbortSignal.timeout(state.research.stage1TimeoutMs)])
    const queries = uniqueQueries(query, args.queries)
    const adapterId = state.search.adapter
    const adapter = runtime.adapters.getSearchAdapter(adapterId)
    const rawSearchConfig = state.search.adapters[adapterId] ?? {}
    const privateOutcomes = await mapLimit(queries, 2, q => runPrivateSearch(
      runtime.search,
      adapter,
      rawSearchConfig,
      { query: q, maxResults },
      stageSignal,
    ))
    let sources = fuseSources(privateOutcomes.map(outcome => outcome.result.sources))
    for (const outcome of privateOutcomes) {
      for (const note of outcome.notes) notes.push({ kind: noteKind(note), message: note, provider: adapterId })
    }

    const needLateral = state.research.lateral && (
      sources.length < state.research.minUsableSources ||
      privateOutcomes.every(outcome => outcome.result.sources.length === 0)
    )
    if (needLateral) {
      const lateral = await collectLateralSources(fetchImpl, query, stageSignal)
      sources = fuseSources([sources, lateral.sources])
      notes.push(...lateral.notes)
    }

    const selected = sources.slice(0, fetchTop)
    const fetchedResults = await mapLimit(selected, state.research.concurrency, async source => {
      const result = await fetchWithFallback(ctx, state, runtime, source, maxChars, maxBodyChars, minArticleChars, stageSignal, notes, gaps, fetchImpl, agent)
      return result
    })
    const orderedPages = fetchedResults.map(result => result.page)
    const firstChallenge = fetchedResults.find(result => result.challenge !== undefined)?.challenge
    if (firstChallenge !== undefined) challenge = firstChallenge
    const usable = orderedPages.filter(page => page.error === undefined && page.content.trim().length > 0).length
    const needLateralAfterFetch = state.research.lateral && (
      usable < state.research.minFetchedPages ||
      sources.length < state.research.minUsableSources
    )
    if (needLateralAfterFetch && !needLateral) {
      const lateral = await collectLateralSources(fetchImpl, query, stageSignal)
      const before = sources.length
      sources = fuseSources([sources, lateral.sources])
      notes.push(...lateral.notes)
      const extra = sources.slice(before, fetchTop)
      if (extra.length > 0) {
        const extraPages = await mapLimit(extra, state.research.concurrency, async source => {
          const result = await fetchWithFallback(ctx, state, runtime, source, maxChars, maxBodyChars, minArticleChars, stageSignal, notes, gaps, fetchImpl, agent)
          if (result.challenge !== undefined) challenge = result.challenge
          return result.page
        })
        orderedPages.push(...extraPages)
      }
    }
    const fetched = applyTotalBudget(orderedPages, state.research.maxTotalChars, false)
    const usableAfter = fetched.pages.filter(page => page.error === undefined && page.content.trim().length > 0).length
    const offer = maybeOffer(state, args, runtime, agent, notes, usableAfter, sources.length, fetchTop, options)
    if (timedOut) notes.push({ kind: 'timeout', message: `web_research hit the overall ${timeoutMs} ms deadline; returning partial evidence.` })
    return {
      query,
      sources: sources.slice(0, maxResults).map(source => ({ ...source })),
      fetched: fetched.pages,
      truncated: fetched.truncated,
      ...(notes.length === 0 ? {} : { notes }),
      ...(gaps.length === 0 ? {} : { gaps }),
      ...(offer === undefined ? {} : { offer: offer.offer, offerId: offer.id }),
      ...(challenge === undefined ? {} : { challenge }),
      stage: 'private',
    }
  } catch (error) {
    if (timedOut && !signal.aborted) {
      notes.push({ kind: 'timeout', message: `web_research hit the overall ${timeoutMs} ms deadline; returning partial evidence.` })
      return {
        query,
        sources: [],
        fetched: [],
        truncated: false,
        notes,
        ...(gaps.length === 0 ? {} : { gaps }),
        stage: 'private',
      }
    }
    throw error
  } finally {
    clearTimeout(timer)
  }
}

async function runFanoutStage(
  ctx: Context,
  state: ReturnType<typeof snapshot>,
  args: ResearchArgs,
  runSignal: AbortSignal,
  runtime: ResearchRuntime,
  options: ResearchRunOptions,
  agent: Agent | undefined,
  notes: ResearchNote[],
  gaps: ResearchGap[],
  maxChars: number,
  maxResults: number,
  fetchTop: number,
  maxBodyChars: number,
  minArticleChars: number,
  fetchImpl: ReturnType<typeof createAdapterContext>['fetch'],
): Promise<ResearchValue> {
  const query = args.query.trim()
  let challenge: ChallengeInfo | undefined
  const stageSignal = AbortSignal.any([runSignal, AbortSignal.timeout(state.research.stage2TimeoutMs)])
  const lists: SearchSource[][] = []
  if (state.research.hound) {
    try {
      const hound = await houndSearch(query, {
        engines: HOUND_ENGINES,
        command: state.research.houndCommand,
        expectedVersion: state.research.houndExpectedVersion,
        signal: stageSignal,
      })
      lists.push([...hound.result.sources])
      notes.push({ kind: 'stage', provider: 'hound', message: `Hound used ${hound.usedEngines.join(', ') || 'no engines'}; blocked: ${hound.blockedEngines.join(', ') || 'none'}` })
    } catch (error) {
      notes.push({ kind: 'provider', provider: 'hound', message: error instanceof Error ? error.message : String(error) })
    }
  }
  const tryAdapter = async (id: string) => {
    const adapter = runtime.adapters.getSearchAdapter(id)
    if (adapter === undefined) return
    const config = state.search.adapters[id] ?? adapter.manifest.defaults
    try {
      const result = await runtime.search.preview(id, config as JsonObject, { query, maxResults: 8 }, stageSignal)
      lists.push(result.sources as SearchSource[])
      for (const note of result.notes ?? []) notes.push({ kind: noteKind(note), provider: id, message: note })
    } catch (error) {
      notes.push({ kind: 'provider', provider: id, message: error instanceof Error ? error.message : String(error) })
    }
  }
  await tryAdapter('public-searxng')
  await tryAdapter('serpapi')
  await tryAdapter('searchapi')
  let sources = fuseSources(lists)

  if (options.allowStage3 === true && state.research.browser && runtime.browser?.available() === true) {
    const stage3Signal = AbortSignal.any([runSignal, AbortSignal.timeout(state.research.stage3TimeoutMs)])
    for (const engine of ['google', 'yandex', 'baidu'] as const) {
      try {
        const outcome = await runtime.browser.search(engine, query, stage3Signal, agent)
        if (outcome.sources.length > 0) lists.push(outcome.sources)
        notes.push(...outcome.notes.map(message => ({ kind: 'stage' as const, provider: `edge-${engine}`, message })))
      } catch (error) {
        notes.push({ kind: 'provider', provider: `edge-${engine}`, message: error instanceof Error ? error.message : String(error) })
      }
    }
    sources = fuseSources(lists)
  }

  const selected = sources.slice(0, fetchTop)
  const pageResults = await mapLimit(selected, state.research.concurrency, async source => {
    const result = await fetchWithFallback(ctx, state, runtime, source, maxChars, maxBodyChars, minArticleChars, stageSignal, notes, gaps, fetchImpl, agent)
    return result
  })
  const pages = pageResults.map(result => result.page)
  const foundChallenge = pageResults.find(result => result.challenge !== undefined)?.challenge
  if (foundChallenge !== undefined) challenge = foundChallenge
  const fetched = applyTotalBudget(pages, state.research.maxTotalChars, false)
  return {
    query,
    sources: sources.slice(0, maxResults).map(source => ({ ...source })),
    fetched: fetched.pages,
    truncated: fetched.truncated,
    ...(notes.length === 0 ? {} : { notes }),
    ...(gaps.length === 0 ? {} : { gaps }),
    ...(challenge === undefined ? {} : { challenge }),
    stage: 'fanout',
  }
}

async function fetchWithFallback(
  ctx: Context,
  state: ReturnType<typeof snapshot>,
  runtime: ResearchRuntime,
  source: SearchSource,
  maxChars: number,
  maxBodyChars: number,
  minArticleChars: number,
  signal: AbortSignal,
  notes: ResearchNote[],
  gaps: ResearchGap[],
  fetchImpl: ReturnType<typeof createAdapterContext>['fetch'],
  agent: Agent | undefined,
): Promise<{ page: FetchedPage; challenge?: ChallengeInfo }> {
  const url = source.url
  const fail = (reason: string): FetchedPage => ({
    url,
    ...(source.title === undefined ? {} : { title: source.title }),
    content: '',
    truncated: false,
    error: reason,
  })
  const direct = await tryFetch(ctx, url, signal, maxChars, maxBodyChars, minArticleChars)
  if (direct.page !== undefined) return { page: direct.page }
  const wall = direct.wall
  if (wall !== undefined) {
    notes.push({ kind: wall.dead ? 'dead' : wall.rateLimited ? 'rate_limit' : 'wall', url, message: wall.message ?? wall.kind })
  }
  let localChallenge: ChallengeInfo | undefined

  // Page-declared alternates and conventional AMP/print variants.
  if (direct.bodyHtml !== undefined && direct.statusCode >= 200 && direct.statusCode < 300) {
    const alternates = extractAlternates(direct.bodyHtml, direct.finalUrl)
    const candidates = [...alternates.amp, ...alternates.print, ...alternates.canonical].filter(candidate => candidate !== url).slice(0, 3)
    for (const candidate of candidates) {
      const alt = await tryFetch(ctx, candidate, signal, maxChars, maxBodyChars, minArticleChars)
      if (alt.page !== undefined) {
        notes.push({ kind: 'fallback', url: candidate, message: 'used page-declared alternate' })
        return { page: { ...alt.page, provenance: 'page alternate' }, ...(localChallenge === undefined ? {} : { challenge: localChallenge }) }
      }
    }
  }

  if (state.research.lateral) {
    const archive = await archiveSourcesFor(fetchImpl, url, signal, { wayback: state.research.wayback })
    notes.push(...archive.notes)
    for (const archived of archive.sources) {
      const result = await tryFetch(ctx, archived.url, signal, maxChars, maxBodyChars, minArticleChars)
      if (result.page !== undefined) {
        notes.push({ kind: 'archive', provider: archived.url.includes('archive.ph') ? 'archive.today' : 'wayback', url: archived.url, message: archived.snippet ?? 'archive copy' })
        return {
          page: {
            ...result.page,
            provenance: archived.url.includes('archive.ph') ? 'archive.today' : 'Wayback Machine',
            ...(archived.publishedAt === undefined ? {} : { snapshotAt: archived.publishedAt }),
          },
        }
      }
      const archiveWall = result.wall
      if (archiveWall?.challenge === true && state.research.browser && runtime.browser?.available() === true) {
        const outcome = await runtime.browser.fetch(archived.url, signal, agent)
        if (outcome.status === 'ready' && outcome.content !== undefined) {
          return {
            page: {
              url: archived.url,
              ...(outcome.title === undefined ? {} : { title: outcome.title }),
              content: clip(outcome.content, maxChars).text,
              truncated: (outcome.content.length > maxChars),
              provenance: archived.url.includes('archive.ph') ? 'archive.today via Edge VM' : 'Wayback via Edge VM',
              ...(archived.publishedAt === undefined ? {} : { snapshotAt: archived.publishedAt }),
            },
          }
        }
        if (outcome.status === 'challenge' && outcome.vm !== undefined) {
          localChallenge = { vm: outcome.vm, url: archived.url, status: 'handoff', ...(outcome.screenshot === undefined ? {} : { screenshot: outcome.screenshot }) }
        }
      }
    }
  }

  if (wall?.challenge === true && state.research.browser && runtime.browser?.available() === true) {
    const outcome = await runtime.browser.fetch(url, signal, agent)
    if (outcome.status === 'ready' && outcome.content !== undefined) {
      return {
        page: {
          url: outcome.url ?? url,
          ...(outcome.title === undefined ? {} : { title: outcome.title }),
          content: clip(outcome.content, maxChars).text,
          truncated: outcome.content.length > maxChars,
          provenance: 'Edge VM',
        },
      }
    }
    if (outcome.status === 'challenge' && outcome.vm !== undefined) {
      localChallenge = { vm: outcome.vm, url, status: 'handoff', ...(outcome.screenshot === undefined ? {} : { screenshot: outcome.screenshot }) }
    }
    notes.push({ kind: 'captcha', url, provider: 'agent-vm', message: outcome.error ?? 'challenge was not solved' })
  }

  const reason = wall?.message ?? direct.error ?? 'no usable content'
  gaps.push({ url, reason, ...(wall?.kind === undefined ? {} : { provider: wall.kind }) })
  return { page: fail(reason), ...(localChallenge === undefined ? {} : { challenge: localChallenge }) }
}

async function tryFetch(
  ctx: Context,
  url: string,
  signal: AbortSignal,
  budget = 12_000,
  maxBodyChars = 2_000_000,
  minArticleChars = 200,
): Promise<{ page?: FetchedPage; wall?: WallAssessment; error?: string; bodyHtml?: string; finalUrl: string; statusCode: number }> {
  try {
    const result = await ctx.web.fetch({ url }, signal)
    const body = result.body.content
    const assessment = assessResponse(result.statusCode, body, result.body.kind === 'html' ? 'text/html' : 'text/plain')
    if (!isUsableResponse(result.statusCode, body, result.body.kind === 'html' ? 'text/html' : 'text/plain')) {
      return {
        wall: assessment,
        finalUrl: result.url,
        statusCode: result.statusCode,
        ...(result.body.kind === 'html' ? { bodyHtml: body } : {}),
        ...(assessment.message === undefined ? {} : { error: assessment.message }),
      }
    }
    const page = await toPage(result, url, undefined, budget, maxBodyChars, minArticleChars)
    return { page, finalUrl: result.url, statusCode: result.statusCode }
  } catch (error) {
    const wall = assessFetchError(error)
    return { wall, error: redactText(errorMessage(error)), finalUrl: url, statusCode: 0 }
  }
}

async function toPage(
  result: WebFetchResult,
  url: string,
  title: string | undefined,
  budget: number,
  maxBodyChars: number,
  minArticleChars: number,
): Promise<FetchedPage> {
  if (result.body.kind === 'text') {
    const clipped = clip(result.body.content, budget)
    return {
      url,
      ...(title === undefined ? {} : { title }),
      content: clipped.text,
      truncated: result.truncated || clipped.truncated,
    }
  }
  const readable = await extractReadable(result.body.content, result.url, {
    minArticleChars,
    maxArticleChars: budget,
    maxBodyChars,
  }).catch(() => undefined)
  const content = readable?.html ?? readable?.text ?? result.body.content
  const markdown = turndown.turndown(content)
  const clipped = clip(markdown, budget)
  const pageTitle = readable?.title ?? title
  return {
    url,
    ...(pageTitle === undefined ? {} : { title: pageTitle }),
    content: clipped.text,
    truncated: result.truncated || readable?.truncated === true || clipped.truncated,
  }
}

async function fetchPages(
  ctx: Context,
  state: ReturnType<typeof snapshot>,
  selected: readonly SearchSource[],
  maxChars: number,
  signal: AbortSignal,
  timedOut: boolean,
  userSignal: AbortSignal,
): Promise<FetchedPage[]> {
  const fetchConfig = state.fetch.adapters[state.fetch.adapter]
  const maxBodyChars = readNumber(fetchConfig?.maxBodyChars, 2_000_000)
  const minArticleChars = readNumber(fetchConfig?.minArticleChars, 200)
  return await mapLimit(selected, state.research.concurrency, async source => {
    try {
      const result = await ctx.web.fetch({ url: source.url }, signal)
      if (result.statusCode < 200 || result.statusCode >= 300) {
        return {
          url: source.url,
          ...(source.title === undefined ? {} : { title: source.title }),
          content: '',
          truncated: false,
          error: `HTTP ${result.statusCode}`,
        }
      }
      return await toPage(result, source.url, source.title, maxChars, maxBodyChars, minArticleChars)
    } catch (error) {
      if (timedOut || userSignal.aborted) throw error
      return {
        url: source.url,
        ...(source.title === undefined ? {} : { title: source.title }),
        content: '',
        truncated: false,
        error: redactText(errorMessage(error)),
      }
    }
  })
}

function maybeOffer(
  state: ReturnType<typeof snapshot>,
  args: ResearchArgs,
  runtime: ResearchRuntime,
  agent: Agent | undefined,
  notes: ResearchNote[],
  usablePages: number,
  sourceCount: number,
  fetchTop: number,
  options: ResearchRunOptions,
): { id: string; offer: ResearchOffer } | undefined {
  if (options.suppressOffer === true || !state.research.offerFanout) return undefined
  const usableRequired = fetchTop > 0 ? state.research.minFetchedPages : 0
  const thin = sourceCount < state.research.minUsableSources || usablePages < usableRequired
  if (!thin) return undefined
  const sessionId = (agent as unknown as { session?: { id?: string } } | undefined)?.session?.id
  if (sessionId === undefined) return undefined
  const record = runtime.offers.create(sessionId, args, !state.research.requireStage3Approval)
  const reason = sourceCount === 0
    ? 'Private search returned no usable sources.'
    : usablePages < usableRequired
      ? 'Private results were thin or blocked by walls.'
      : 'Private results did not meet the configured quality threshold.'
  notes.push({ kind: 'stage', message: 'Fan-out was offered but not used. No public or non-private source was contacted.' })
  return {
    id: record.id,
    offer: {
      available: true,
      reason,
      stages: [
        'Stage 2: Hound, public SearXNG, and configured APIs',
        'Stage 3: Google/Yandex/Baidu via Edge only if Stage 2 fails',
      ],
    },
  }
}

function applyTotalBudget(pages: FetchedPage[], maxTotalChars: number, initialTruncated: boolean): { pages: FetchedPage[]; truncated: boolean } {
  let remaining = maxTotalChars
  let truncated = initialTruncated
  const out = pages.map(page => {
    truncated ||= page.truncated
    if (page.content.length <= remaining) {
      remaining -= page.content.length
      return page
    }
    const clipped = clip(page.content, Math.max(0, remaining))
    remaining = 0
    truncated ||= clipped.truncated
    return { ...page, content: clipped.text, truncated: true }
  })
  return { pages: out, truncated }
}

function validateConfig(state: ReturnType<typeof snapshot>): void {
  if (!state.research.enabled) throw new Error('web_research is disabled')
  if (state.research.defaultFetchTop > state.research.maxFetch) {
    throw new SearchToolsError('research.defaultFetchTop must not exceed research.maxFetch', 'RESEARCH_CONFIG_INVALID')
  }
  if (state.research.maxCharsPerPage > state.research.maxTotalChars) {
    throw new SearchToolsError('research.maxCharsPerPage must not exceed research.maxTotalChars', 'RESEARCH_CONFIG_INVALID')
  }
}

function uniqueQueries(query: string, extras: readonly string[] | undefined): string[] {
  const out: string[] = []
  for (const value of [query, ...(extras ?? [])]) {
    const trimmed = value.trim()
    if (trimmed.length > 0 && !out.includes(trimmed)) out.push(trimmed)
  }
  return out.slice(0, 4)
}

function noteKind(note: string): ResearchNote['kind'] {
  if (/429|rate.?limit/i.test(note)) return 'rate_limit'
  if (/captcha|challenge|turnstile|cloudflare/i.test(note)) return 'wall'
  if (/blocked|403|forbidden/i.test(note)) return 'wall'
  if (/timeout|timed out/i.test(note)) return 'timeout'
  return 'provider'
}

export function researchMeta(value: ResearchValue): Record<string, unknown> {
  return {
    query: value.query,
    sourceCount: value.sources.length,
    sources: value.sources.slice(0, 8).map(source => ({
      url: source.url,
      ...(source.title === undefined ? {} : { title: source.title }),
      domain: hostOf(source.url),
    })),
    fetched: value.fetched.map(page => ({
      url: page.url,
      ...(page.title === undefined ? {} : { title: page.title }),
      chars: page.content.length,
      ...(page.error === undefined ? {} : { error: page.error }),
      ...(page.provenance === undefined ? {} : { provenance: page.provenance }),
      ...(page.snapshotAt === undefined ? {} : { snapshotAt: page.snapshotAt }),
    })),
    truncated: value.truncated,
    ...(value.notes === undefined ? {} : { notes: value.notes.slice(0, 12) }),
    ...(value.gaps === undefined ? {} : { gaps: value.gaps.slice(0, 12) }),
    ...(value.offer === undefined ? {} : { offer: value.offer }),
    ...(value.offerId === undefined ? {} : { offerId: value.offerId }),
    ...(value.challenge === undefined ? {} : { challenge: value.challenge }),
    ...(value.stage === undefined ? {} : { stage: value.stage }),
  }
}

function timeoutError(timeoutMs: number): SearchToolsError {
  return new SearchToolsError(`web_research timed out after ${timeoutMs} ms`, 'WEB_RESEARCH_TIMEOUT')
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return url
  }
}

function finite(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)))
}
