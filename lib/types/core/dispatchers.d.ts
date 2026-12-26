/**
 * Stable DSH providers. Their ids never change when an adapter is added or
 * swapped; the selected adapter lives in plugin Config.
 */
import type { Context } from '@deepseek-ai/cordis';
import { type WebFetchProvider, type WebFetchRequest, type WebFetchResult, type WebSearchProvider, type WebSearchRequest, type WebSearchResult } from '@deepseek-ai/dsh-web';
import type { Config } from '../config.ts';
import type { AdapterContext } from './host-types.ts';
import { Diagnostics } from './diagnostics.ts';
import { SearchToolsService } from './service.ts';
import type { AdapterListResponse, CacheStats, ProbeResult } from './types.ts';
import type { JsonObject } from './types.ts';
export declare const SEARCH_PROVIDER_ID = "dsh-search-tools";
export declare const FETCH_PROVIDER_ID = "dsh-search-tools-fetch";
/** Build the host services an adapter is allowed to use. */
export declare function createAdapterContext(ctx: Context): AdapterContext;
export declare class SearchDispatcher implements WebSearchProvider {
    private readonly config;
    private readonly adapters;
    readonly id = "dsh-search-tools";
    private readonly runtimes;
    private readonly diagnostics;
    private readonly adapterContext;
    constructor(ctx: Context, config: Config, adapters: SearchToolsService, diagnostics: Diagnostics);
    available(): boolean;
    search(request: WebSearchRequest, signal?: AbortSignal): Promise<WebSearchResult>;
    clearCache(): void;
    cacheStats(): CacheStats;
    manifests(): AdapterListResponse;
    probe(adapterId: string, rawConfig: JsonObject, signal?: AbortSignal): Promise<ProbeResult>;
    /** Run one search with unsaved draft config, without touching the cache. */
    preview(adapterId: string, rawConfig: JsonObject, request: {
        query: string;
        maxResults?: number;
    }, signal?: AbortSignal): Promise<{
        sources: unknown[];
        content?: string;
        truncated: boolean;
        notes?: readonly string[];
    }>;
    private runtimeFor;
}
export declare class FetchDispatcher implements WebFetchProvider {
    private readonly config;
    private readonly adapters;
    readonly id = "dsh-search-tools-fetch";
    private readonly runtimes;
    private readonly diagnostics;
    private readonly adapterContext;
    constructor(ctx: Context, config: Config, adapters: SearchToolsService, diagnostics: Diagnostics);
    available(): boolean;
    fetch(request: WebFetchRequest, signal?: AbortSignal): Promise<WebFetchResult>;
    manifests(): AdapterListResponse;
    probe(adapterId: string, rawConfig: JsonObject, url: string, signal?: AbortSignal): Promise<ProbeResult>;
    /** Run one fetch with unsaved draft config, without touching any cache. */
    preview(adapterId: string, rawConfig: JsonObject, request: {
        url: string;
    }, signal?: AbortSignal): Promise<WebFetchResult>;
    private runtimeFor;
}
//# sourceMappingURL=dispatchers.d.ts.map