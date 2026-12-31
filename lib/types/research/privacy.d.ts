/** Privacy-tier selection for search adapters and engines. */
import type { AdapterManifest, JsonObject, SearchResult, SearchSource } from '../core/types.ts';
import type { SearchAdapter } from '../core/host-types.ts';
import type { SearchDispatcher } from '../core/dispatchers.ts';
export type PrivacyTier = 'private' | 'shared-proxy' | 'non-private' | 'mixed';
/** Engines safe to use before the user approves fan-out. */
export declare const PRIVATE_LOCAL_ENGINES: readonly ["duckduckgo", "brave"];
export declare const LESS_PRIVATE_LOCAL_ENGINES: readonly ["bing", "so360"];
export declare function manifestPrivacy(manifest: AdapterManifest): PrivacyTier;
export interface PrivateSearchPlan {
    adapterId?: string;
    config?: JsonObject;
    note?: string;
}
/** Produce the Stage 1 search config, filtering mixed adapters to private engines. */
export declare function planPrivateSearch(adapter: SearchAdapter, rawConfig: JsonObject): PrivateSearchPlan;
export interface PrivateSearchOutcome {
    result: SearchResult;
    notes: string[];
}
/** Run one Stage 1 search through the dispatcher with a filtered private config. */
export declare function runPrivateSearch(dispatcher: SearchDispatcher | undefined, adapter: SearchAdapter | undefined, rawConfig: JsonObject, request: {
    query: string;
    maxResults?: number;
}, signal: AbortSignal): Promise<PrivateSearchOutcome>;
/** Deduplicate sources by URL and keep the first title/snippet seen. */
export declare function fuseSources(lists: readonly (readonly {
    url: string;
    title?: string;
    snippet?: string;
}[])[]): SearchSource[];
//# sourceMappingURL=privacy.d.ts.map