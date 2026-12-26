/** Search → fetch → clip pipeline for the `web_research` tool. */
import type { Context } from '@deepseek-ai/cordis';
import type { Config } from '../config.ts';
import type { SearchSource } from '../core/types.ts';
export interface ResearchArgs {
    query: string;
    max_results?: number;
    fetch_top?: number;
    max_chars?: number;
}
export interface FetchedPage {
    url: string;
    title?: string;
    content: string;
    truncated: boolean;
    error?: string;
}
export interface ResearchValue {
    query: string;
    sources: SearchSource[];
    fetched: FetchedPage[];
    truncated: boolean;
}
export declare function runResearch(ctx: Context, config: Config, args: ResearchArgs, signal: AbortSignal): Promise<ResearchValue>;
export declare function researchMeta(value: ResearchValue): Record<string, unknown>;
//# sourceMappingURL=pipeline.d.ts.map