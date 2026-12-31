/** Public SearXNG pool configuration. */

import type { AdapterIssue, AdapterValidation } from '../../../core/types.ts'
import { isRecord, issue, readBoolean, readNumber, readString, result } from '../../../shared/validation.ts'

export interface PublicSearxngConfig {
  enabled: boolean
  feedUrl: string
  maxInstances: number
  maxAttempts: number
  timeoutMs: number
  cacheTtlMs: number
  safesearch: 0 | 1 | 2
  engines: string[]
  excludeDomains: string[]
}

export const DEFAULT_PUBLIC_SEARXNG_CONFIG: PublicSearxngConfig = {
  enabled: true,
  feedUrl: 'https://searx.space/data/instances.json',
  maxInstances: 40,
  maxAttempts: 4,
  timeoutMs: 8_000,
  cacheTtlMs: 3_600_000,
  safesearch: 1,
  engines: [],
  excludeDomains: [],
}

function clampInt(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)))
}

export function normalizePublicSearxngConfig(raw: unknown): PublicSearxngConfig {
  const value = isRecord(raw) ? raw : {}
  const safesearch = readNumber(value.safesearch, 1)
  const engines = Array.isArray(value.engines) ? value.engines.filter((v): v is string => typeof v === 'string') : []
  const excludeDomains = Array.isArray(value.excludeDomains) ? value.excludeDomains.filter((v): v is string => typeof v === 'string') : []
  return {
    enabled: readBoolean(value.enabled, DEFAULT_PUBLIC_SEARXNG_CONFIG.enabled),
    feedUrl: readString(value.feedUrl, DEFAULT_PUBLIC_SEARXNG_CONFIG.feedUrl).trim() || DEFAULT_PUBLIC_SEARXNG_CONFIG.feedUrl,
    maxInstances: clampInt(readNumber(value.maxInstances, DEFAULT_PUBLIC_SEARXNG_CONFIG.maxInstances), 1, 100),
    maxAttempts: clampInt(readNumber(value.maxAttempts, DEFAULT_PUBLIC_SEARXNG_CONFIG.maxAttempts), 1, 8),
    timeoutMs: clampInt(readNumber(value.timeoutMs, DEFAULT_PUBLIC_SEARXNG_CONFIG.timeoutMs), 1_000, 30_000),
    cacheTtlMs: clampInt(readNumber(value.cacheTtlMs, DEFAULT_PUBLIC_SEARXNG_CONFIG.cacheTtlMs), 0, 86_400_000),
    safesearch: safesearch === 0 || safesearch === 1 || safesearch === 2 ? safesearch : 1,
    engines,
    excludeDomains,
  }
}

export function validatePublicSearxngConfig(raw: unknown): AdapterValidation {
  const value = isRecord(raw) ? raw : {}
  const issues: AdapterIssue[] = []
  if (value.enabled !== undefined && typeof value.enabled !== 'boolean') issues.push(issue('enabled', 'enabled must be a boolean', 'field.boolean', { label: 'Enabled' }))
  if (value.feedUrl !== undefined && typeof value.feedUrl !== 'string') issues.push(issue('feedUrl', 'feedUrl must be a string', 'field.string', { label: 'Feed URL' }))
  if (value.maxAttempts !== undefined && (typeof value.maxAttempts !== 'number' || value.maxAttempts < 1)) issues.push(issue('maxAttempts', 'maxAttempts must be at least 1', 'field.number', { label: 'Attempts' }))
  return result(issues)
}
