/** Map a SearXNG JSON payload to the portable search result shape. */
import type { SearchResult } from '../../../core/types.ts';
export interface SearxngJsonResult {
    url?: unknown;
    title?: unknown;
    content?: unknown;
    publishedDate?: unknown;
    published_date?: unknown;
}
export interface SearxngJsonPayload {
    results?: unknown;
    answers?: unknown;
    infoboxes?: unknown;
    unresponsive_engines?: unknown;
}
export interface ParseOptions {
    includeDomains?: readonly string[];
    excludeDomains?: readonly string[];
}
export declare function parseSearxngJson(payload: unknown, instance: string, options?: ParseOptions): SearchResult;
//# sourceMappingURL=parse-json.d.ts.map