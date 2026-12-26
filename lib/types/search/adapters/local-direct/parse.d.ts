/** Local HTML parsers. Fixtures own selector coverage. */
import type { SearchResult, SearchSource } from '../../../core/types.ts';
import type { LocalDirectEngine } from './schema.ts';
export interface LocalDirectParseOptions {
    includeDomains?: readonly string[];
    excludeDomains?: readonly string[];
}
/** `rawSources` includes results removed by the domain filters. */
export type LocalDirectParseResult = SearchResult & {
    readonly rawSources: readonly SearchSource[];
};
export declare function parseDuckDuckGo(html: string, options?: LocalDirectParseOptions): LocalDirectParseResult;
export declare function parseBing(html: string, options?: LocalDirectParseOptions): LocalDirectParseResult;
/** 360's visible link is a `so.com/link` redirector; `data-mdurl` is the target. */
export declare function parseSo360(html: string, options?: LocalDirectParseOptions): LocalDirectParseResult;
/**
 * Brave's result links are direct hrefs, not redirectors. Only server-rendered
 * `data-type="web"` snippets are results; sponsored cards do not carry that
 * marker and are deliberately ignored.
 */
export declare function parseBrave(html: string, options?: LocalDirectParseOptions): LocalDirectParseResult;
export declare function isLocalDirectNoResults(engine: LocalDirectEngine, html: string): boolean;
/** Resolve a DDG `/l/?uddg=...` link without fetching the redirector. */
export declare function unwrapDuckDuckGo(raw: string, base: string): string | undefined;
/** Resolve a Bing `/ck/a?...u=a1<base64url>` link without fetching the redirector. */
export declare function unwrapBing(raw: string, base: string): string | undefined;
//# sourceMappingURL=parse.d.ts.map