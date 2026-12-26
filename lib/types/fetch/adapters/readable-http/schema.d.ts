/** Readable HTTP fetch adapter config: defaults, normalisation, validation. Browser-safe. */
import type { AdapterValidation } from '../../../core/types.ts';
export interface ReadableHttpConfig {
    enabled: boolean;
    readability: boolean;
    minArticleChars: number;
    maxArticleChars: number;
    maxResponseBytes: number;
    maxBodyChars: number;
    timeoutMs: number;
    maxRedirects: number;
    userAgent: string;
    failOpen: boolean;
}
export declare const DEFAULT_READABLE_HTTP_CONFIG: ReadableHttpConfig;
export declare function normalizeReadableHttpConfig(raw: unknown): ReadableHttpConfig;
export declare function validateReadableHttpConfig(raw: unknown): AdapterValidation;
//# sourceMappingURL=schema.d.ts.map