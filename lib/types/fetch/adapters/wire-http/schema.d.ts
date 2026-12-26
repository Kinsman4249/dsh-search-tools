/** wire-http fetch adapter config: defaults, normalisation, validation. Browser-safe. */
import type { AdapterValidation } from '../../../core/types.ts';
export type WireProfile = 'chrome' | 'firefox';
export interface WireHttpConfig {
    enabled: boolean;
    profile: WireProfile;
    timeoutMs: number;
    maxResponseBytes: number;
    maxBodyChars: number;
    maxRedirects: number;
    locale: string;
    readability: boolean;
    minArticleChars: number;
    maxArticleChars: number;
    failOpen: boolean;
    pdf: boolean;
    maxPdfPages: number;
}
export declare const DEFAULT_WIRE_HTTP_CONFIG: WireHttpConfig;
export declare function normalizeWireHttpConfig(raw: unknown): WireHttpConfig;
export declare function validateWireHttpConfig(raw: unknown): AdapterValidation;
//# sourceMappingURL=schema.d.ts.map