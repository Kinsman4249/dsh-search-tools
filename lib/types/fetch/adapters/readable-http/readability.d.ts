/** Lazy Readability extraction over linkedom. Host-only. */
export interface ReadableOptions {
    minArticleChars: number;
    maxArticleChars: number;
    maxBodyChars: number;
    /** Optional HTML safety cap; defaults to four times the text cap, bounded by maxBodyChars. */
    maxHtmlChars?: number;
}
export interface ReadableExtraction {
    html?: string;
    text?: string;
    title?: string;
    byline?: string;
    excerpt?: string;
    siteName?: string;
    lang?: string;
    publishedTime?: string;
    /** True when the returned text or HTML was cut to fit the configured caps. */
    truncated: boolean;
    textChars: number;
    htmlChars: number;
}
/**
 * Extract the main article. Returns undefined when the input is not an article.
 *
 * `maxArticleChars` is a text-character cap, not an HTML cap. HTML is kept only
 * when it fits a separate safety cap and can be truncated by block nodes; when
 * that is not possible the extractor returns text instead of broken markup.
 *
 * linkedom is used instead of jsdom because jsdom's `tr46` dependency calls
 * `createRequire(...).resolve.paths`, which DSH's profile-resolution hook does
 * not implement. linkedom is smaller, has no native deps, and is sufficient
 * for Readability's DOM traversal.
 */
export declare function extractReadable(html: string, url: string, options: ReadableOptions): Promise<ReadableExtraction | undefined>;
//# sourceMappingURL=readability.d.ts.map