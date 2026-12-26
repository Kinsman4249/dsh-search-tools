/** URL normalisation and domain filters shared by host and page. */
/** Whether a string is a syntactically valid http(s) URL. */
export declare function isHttpUrl(value: string): boolean;
/**
 * Normalise a SearXNG base URL: trim, require http(s), reject embedded
 * credentials, drop query/hash, drop a trailing `/search` segment, and remove
 * trailing slashes.
 */
export declare function normalizeInstanceUrl(raw: string): string;
/** Normalise a result URL for deduplication: drop hash and common tracking params. */
export declare function normalizeResultUrl(raw: string): string;
/** Hostname of a URL, or undefined for malformed input. */
export declare function hostOf(raw: string): string | undefined;
/** Suffix-aware domain match: `example.com` matches `www.example.com`. */
export declare function domainMatches(host: string, pattern: string): boolean;
/** Redact query strings and credentials from a URL for logs and diagnostics. */
export declare function displayUrl(raw: string): string;
//# sourceMappingURL=url.d.ts.map