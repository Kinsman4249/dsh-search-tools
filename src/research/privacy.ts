/** Privacy-tier selection for search adapters and engines. */

import type { AdapterManifest, JsonObject, SearchResult, SearchSource } from '../core/types.ts'
import type { SearchAdapter } from '../core/host-types.ts'
import type { SearchDispatcher } from '../core/dispatchers.ts'

export type PrivacyTier = 'private' | 'shared-proxy' | 'non-private' | 'mixed'

/** Engines safe to use before the user approves fan-out. */
export const PRIVATE_LOCAL_ENGINES = ['duckduckgo', 'brave'] as const
export const LESS_PRIVATE_LOCAL_ENGINES = ['bing', 'so360'] as const

export function manifestPrivacy(manifest: AdapterManifest): PrivacyTier {
  if (manifest.privacy !== undefined) return manifest.privacy
  // Built-ins without an explicit tag keep their historical meaning. Unknown
  // third-party adapters fail closed as non-private.
  if (manifest.id === 'searxng') return 'private'
  if (manifest.id === 'local-direct') return 'mixed'
  return 'non-private'
}

export interface PrivateSearchPlan {
  adapterId?: string
  config?: JsonObject
  note?: string
}

/** Produce the Stage 1 search config, filtering mixed adapters to private engines. */
export function planPrivateSearch(adapter: SearchAdapter, rawConfig: JsonObject): PrivateSearchPlan {
  const tier = manifestPrivacy(adapter.manifest)
  if (tier === 'private') return { adapterId: adapter.manifest.id, config: rawConfig }
  if (tier === 'mixed') {
    const engines = Array.isArray(rawConfig.engines)
      ? rawConfig.engines.filter((engine): engine is string => typeof engine === 'string')
      : []
    const privateEngines = engines.filter(engine => (PRIVATE_LOCAL_ENGINES as readonly string[]).includes(engine))
    if (privateEngines.length === 0) {
      return { adapterId: adapter.manifest.id, note: 'No private engines are enabled for this adapter.' }
    }
    return {
      adapterId: adapter.manifest.id,
      config: { ...rawConfig, engines: privateEngines },
    }
  }
  return { note: `Configured adapter "${adapter.manifest.id}" is not a private source.` }
}

export interface PrivateSearchOutcome {
  result: SearchResult
  notes: string[]
}

/** Run one Stage 1 search through the dispatcher with a filtered private config. */
export async function runPrivateSearch(
  dispatcher: SearchDispatcher | undefined,
  adapter: SearchAdapter | undefined,
  rawConfig: JsonObject,
  request: { query: string; maxResults?: number },
  signal: AbortSignal,
): Promise<PrivateSearchOutcome> {
  const empty: SearchResult = { sources: [], truncated: false }
  if (dispatcher === undefined || adapter === undefined) {
    return { result: empty, notes: ['Private search dispatcher is unavailable.'] }
  }
  const plan = planPrivateSearch(adapter, rawConfig)
  if (plan.note !== undefined || plan.config === undefined || plan.adapterId === undefined) {
    return { result: empty, notes: plan.note === undefined ? ['Private search is unavailable.'] : [plan.note] }
  }
  try {
    const result = await dispatcher.preview(plan.adapterId, plan.config, request, signal)
    return {
      result: {
        sources: result.sources as SearchResult['sources'],
        truncated: result.truncated,
        ...(result.content === undefined ? {} : { content: result.content }),
        ...(result.notes === undefined ? {} : { notes: result.notes }),
      },
      notes: result.notes ? [...result.notes] : [],
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { result: empty, notes: [`Private search failed: ${message}`] }
  }
}

/** Deduplicate sources by URL and keep the first title/snippet seen. */
export function fuseSources(lists: readonly (readonly { url: string; title?: string; snippet?: string }[])[]): SearchSource[] {
  const seen = new Set<string>()
  const out: { url: string; title?: string; snippet?: string }[] = []
  for (const list of lists) {
    for (const source of list) {
      if (seen.has(source.url)) continue
      seen.add(source.url)
      out.push({ ...source })
    }
  }
  return out
}
