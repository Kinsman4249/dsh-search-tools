/** Jina Reader fetch adapter config: defaults, normalisation, validation. Browser-safe. */
import type { AdapterValidation } from '../../../core/types.ts';
export type JinaEngine = 'auto' | 'browser' | 'curl';
export type JinaResponseMode = 'markdown' | 'html' | 'text';
export type JinaRetainImages = 'none' | 'all';
export type JinaRetainLinks = 'none' | 'all';
export type JinaUpstreamProxy = 'none' | 'auto';
export interface JinaReaderConfig {
    enabled: boolean;
    endpoint: string;
    engine: JinaEngine;
    responseMode: JinaResponseMode;
    timeoutMs: number;
    maxResponseBytes: number;
    maxBodyChars: number;
    waitForSelector: string;
    targetSelector: string;
    removeSelector: string;
    includeIframes: boolean;
    includeShadowDom: boolean;
    noCache: boolean;
    respectRobots: boolean;
    retainImages: JinaRetainImages;
    retainLinks: JinaRetainLinks;
    upstreamProxy: JinaUpstreamProxy;
    locale: string;
    userAgent: string;
}
export declare const DEFAULT_JINA_READER_CONFIG: JinaReaderConfig;
export declare function normalizeJinaReaderConfig(raw: unknown): JinaReaderConfig;
export declare function validateJinaReaderConfig(raw: unknown): AdapterValidation;
/**
 * Normalise a Reader endpoint. HTTPS is required for remote endpoints; plain
 * HTTP is only accepted for loopback, where the configured API key cannot
 * cross a network in cleartext.
 */
export declare class JinaEndpointError extends Error {
    readonly code: string;
    constructor(message: string, code: string);
}
export declare function normalizeJinaEndpoint(raw: string): string;
//# sourceMappingURL=schema.d.ts.map