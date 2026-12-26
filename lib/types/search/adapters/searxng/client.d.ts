/** SearXNG runtime: auth, failover, retries, cache, JSON/HTML parsing. */
import type { AdapterContext } from '../../../core/host-types.ts';
import type { CacheStats, ProbeResult, SearchAdapterRuntime, SearchRequest, SearchResult } from '../../../core/types.ts';
export declare class SearxngRuntime implements SearchAdapterRuntime {
    private readonly ctx;
    private readonly getRawConfig;
    private cache;
    private cacheMax;
    private cacheTtl;
    private hits;
    private misses;
    private cursor;
    constructor(ctx: AdapterContext, getRawConfig: () => unknown);
    private config;
    /** Rebuild the LRU when the live config changes its bounds. TTL 0 disables it. */
    private cacheFor;
    available(): boolean;
    search(request: SearchRequest, signal?: AbortSignal): Promise<SearchResult>;
    probe(signal?: AbortSignal): Promise<ProbeResult>;
    clearCache(): void;
    cacheStats(): CacheStats;
    private order;
    private searchInstance;
    private requestPage;
    private requestFormat;
}
/** Probe `/config`, then fall back to a one-result JSON search. Never echoes credentials. */
export declare function probeSearxng(ctx: AdapterContext, rawConfig: unknown, signal?: AbortSignal): Promise<ProbeResult>;
/** Parse `Retry-After` as delta-seconds or an HTTP date; ignore negative/invalid values. */
export declare function parseRetryAfterMs(value: string | null, now?: number): number | undefined;
//# sourceMappingURL=client.d.ts.map