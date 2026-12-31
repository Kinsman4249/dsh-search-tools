/** Public SearXNG pool configuration. */
import type { AdapterValidation } from '../../../core/types.ts';
export interface PublicSearxngConfig {
    enabled: boolean;
    feedUrl: string;
    maxInstances: number;
    maxAttempts: number;
    timeoutMs: number;
    cacheTtlMs: number;
    safesearch: 0 | 1 | 2;
    engines: string[];
    excludeDomains: string[];
}
export declare const DEFAULT_PUBLIC_SEARXNG_CONFIG: PublicSearxngConfig;
export declare function normalizePublicSearxngConfig(raw: unknown): PublicSearxngConfig;
export declare function validatePublicSearxngConfig(raw: unknown): AdapterValidation;
//# sourceMappingURL=schema.d.ts.map