/** SearXNG adapter config: defaults, normalisation, validation. Browser-safe. */
import type { AdapterValidation } from '../../../core/types.ts';
export type SearxngAuthType = 'none' | 'bearer' | 'basic';
export type SearxngTimeRange = '' | 'day' | 'week' | 'month' | 'year';
export type SearxngStrategy = 'ordered' | 'round-robin';
export type SearxngFormat = 'auto' | 'json' | 'html';
export type SearxngMethod = 'GET' | 'POST';
export interface SearxngInstance {
    url: string;
    enabled: boolean;
    label: string;
}
export interface SearxngConfig {
    enabled: boolean;
    instances: SearxngInstance[];
    engines: string[];
    categories: string[];
    language: string;
    safesearch: 0 | 1 | 2;
    timeRange: SearxngTimeRange;
    pages: number;
    maxResults: number;
    strategy: SearxngStrategy;
    method: SearxngMethod;
    format: SearxngFormat;
    auth: {
        type: SearxngAuthType;
    };
    requestTimeoutMs: number;
    deadlineMs: number;
    retries: number;
    cacheTtlMs: number;
    cacheMaxEntries: number;
    userAgent: string;
    proxy: string;
    includeDomains: string[];
    excludeDomains: string[];
}
export declare const DEFAULT_SEARXNG_CONFIG: SearxngConfig;
/** Merge defaults, normalise instances/tags, and keep unknown keys for forward compatibility. */
export declare function normalizeSearxngConfig(raw: unknown): SearxngConfig;
export declare function validateSearxngConfig(raw: unknown): AdapterValidation;
//# sourceMappingURL=schema.d.ts.map