/** local-direct adapter config: defaults, normalisation, and validation. Browser-safe. */
import type { AdapterValidation } from '../../../core/types.ts';
export type LocalDirectEngine = 'duckduckgo' | 'bing' | 'brave' | 'so360';
export type LocalDirectMarket = 'auto' | 'us-en' | 'cn-zh' | 'gb-en' | 'jp-ja' | 'de-de' | 'fr-fr';
export type LocalDirectSafeSearch = 'off' | 'moderate' | 'strict';
export type LocalDirectProfile = 'chrome' | 'firefox';
export interface LocalDirectConfig {
    enabled: boolean;
    engines: LocalDirectEngine[];
    market: LocalDirectMarket;
    safeSearch: LocalDirectSafeSearch;
    maxResults: number;
    maxPerHost: number;
    profile: LocalDirectProfile;
    requestTimeoutMs: number;
    deadlineMs: number;
    retries: number;
    minIntervalMs: number;
    cacheTtlMs: number;
    cacheMaxEntries: number;
    maxResponseBytes: number;
    proxy: string;
    includeDomains: string[];
    excludeDomains: string[];
}
export declare const LOCAL_DIRECT_ENGINES: readonly LocalDirectEngine[];
export declare const LOCAL_DIRECT_MARKETS: readonly LocalDirectMarket[];
export declare const LOCAL_DIRECT_SAFE_SEARCH: readonly LocalDirectSafeSearch[];
export declare const LOCAL_DIRECT_PROFILES: readonly LocalDirectProfile[];
export declare const DEFAULT_LOCAL_DIRECT_CONFIG: LocalDirectConfig;
/** Merge defaults and normalise engines/domain lists. */
export declare function normalizeLocalDirectConfig(raw: unknown): LocalDirectConfig;
export declare function validateLocalDirectConfig(raw: unknown): AdapterValidation;
export declare function enabledEngines(config: LocalDirectConfig): LocalDirectEngine[];
//# sourceMappingURL=schema.d.ts.map