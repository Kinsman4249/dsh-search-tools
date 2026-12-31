/** Targeted lateral retrieval: alternates, archives, datasets, and scholarly APIs. */
import type { FetchLike } from '../core/host-types.ts';
import type { SearchSource } from '../core/types.ts';
import type { ResearchNote } from './types.ts';
export interface LateralProviderResult {
    sources: SearchSource[];
    notes: ResearchNote[];
}
export interface Alternates {
    amp: string[];
    print: string[];
    canonical: string[];
    feeds: string[];
    sitemaps: string[];
    oembed: string[];
    search: string[];
    metadata: string[];
}
/** Read page-declared alternates and common URL variants. */
export declare function extractAlternates(html: string, baseUrl: string): Alternates;
/** Wayback availability lookup, returning the closest snapshot URL and timestamp. */
export declare function waybackSnapshot(fetchImpl: FetchLike, url: string, signal: AbortSignal): Promise<{
    url: string;
    timestamp?: string;
} | undefined>;
/** archive.today newest snapshot URL. The page may present a bot wall; Edge can solve it. */
export declare function archiveTodayUrl(url: string): string;
/** GitHub repository search for dumps and mirror repositories. */
export declare function githubSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult>;
/** Hugging Face dataset search for text corpora and dumps. */
export declare function hfDatasetSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult>;
/** Search rows in one Hugging Face dataset through the datasets-server API. */
export declare function hfDatasetRows(fetchImpl: FetchLike, datasetId: string, query: string, signal: AbortSignal): Promise<LateralProviderResult>;
/** Internet Archive item metadata search for public text dumps and collections. */
export declare function internetArchiveSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult>;
/** Crossref works search. */
export declare function crossrefSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult>;
/** OpenAlex works search. */
export declare function openAlexSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult>;
/** arXiv API search. */
export declare function arxivSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult>;
/** Europe PMC search, covering PubMed and open-access life sciences. */
export declare function europePmcSources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult>;
/** Run the high-yield scholarly providers in parallel. */
export declare function scholarlySources(fetchImpl: FetchLike, query: string, signal: AbortSignal): Promise<LateralProviderResult>;
/** Run dataset and scholarly lookups for a thin or walled Stage 1 result. */
export declare function collectLateralSources(fetchImpl: FetchLike, query: string, signal: AbortSignal, options?: {
    dataset?: boolean;
    scholarly?: boolean;
}): Promise<LateralProviderResult>;
/** Archive fallbacks for one dead or blocked URL. */
export declare function archiveSourcesFor(fetchImpl: FetchLike, url: string, signal: AbortSignal, options?: {
    wayback?: boolean;
}): Promise<LateralProviderResult>;
//# sourceMappingURL=lateral.d.ts.map