/** Reciprocal-rank fusion and domain diversity for local-direct results. */
import type { SearchSource } from '../../../core/types.ts';
import type { LocalDirectEngine } from './schema.ts';
export interface EngineSources {
    engine: LocalDirectEngine;
    sources: readonly SearchSource[];
}
export interface FusedSources {
    sources: SearchSource[];
    truncated: boolean;
}
/** Fuse first-page rankings locally; higher-ranked results from either engine win. */
export declare function fuseSources(results: readonly EngineSources[], limit: number, maxPerHost: number): FusedSources;
//# sourceMappingURL=fusion.d.ts.map