/** Plain stored configuration shared by host, tests, and the settings page. */
import type { JsonObject } from '../core/types.ts';
import { type JinaReaderConfig } from '../fetch/adapters/jina-reader/schema.ts';
import { type ReadableHttpConfig } from '../fetch/adapters/readable-http/schema.ts';
import { type WireHttpConfig } from '../fetch/adapters/wire-http/schema.ts';
import { type LocalDirectConfig } from '../search/adapters/local-direct/schema.ts';
import { type SearxngConfig } from '../search/adapters/searxng/schema.ts';
export interface SearchSection {
    adapter: string;
    adapters: Record<string, JsonObject>;
}
export interface FetchSection {
    adapter: string;
    adapters: Record<string, JsonObject>;
}
export interface ResearchConfig {
    enabled: boolean;
    maxResults: number;
    maxFetch: number;
    defaultFetchTop: number;
    maxCharsPerPage: number;
    maxTotalChars: number;
    concurrency: number;
    timeoutMs: number;
    stage1TimeoutMs: number;
    stage2TimeoutMs: number;
    stage3TimeoutMs: number;
    minUsableSources: number;
    minFetchedPages: number;
    offerFanout: boolean;
    requireStage3Approval: boolean;
    wayback: boolean;
    lateral: boolean;
    browser: boolean;
    browserVpnCheck: boolean;
    hound: boolean;
    houndCommand: string;
    houndExpectedVersion: string;
    captchaProvider: string;
    captchaModel: string;
}
export interface ActivationConfig {
    previousSearchProvider: string;
    previousFetchProvider: string;
}
export interface StoredConfig {
    search: SearchSection;
    fetch: FetchSection;
    research: ResearchConfig;
    activation: ActivationConfig;
}
export declare const DEFAULT_RESEARCH_CONFIG: ResearchConfig;
export declare const DEFAULT_ACTIVATION_CONFIG: ActivationConfig;
export declare const DEFAULT_SEARCH_SECTION: SearchSection;
export declare const DEFAULT_FETCH_SECTION: FetchSection;
export declare const DEFAULT_STORED_CONFIG: StoredConfig;
/** Built-in adapter config types, re-exported for adapter implementations. */
export type { JinaReaderConfig, LocalDirectConfig, ReadableHttpConfig, SearxngConfig, WireHttpConfig };
//# sourceMappingURL=defaults.d.ts.map