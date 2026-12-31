/** Same-origin calls to the host routes; `document.baseURI` respects --public-url. */
import type { AdapterListResponse, AdapterManifest, JsonObject, ProbeResult, StatusResponse } from '../core/types.ts';
export interface SearchPreviewResult {
    ok: boolean;
    sources?: Array<{
        url: string;
        title?: string;
        snippet?: string;
    }>;
    content?: string;
    truncated?: boolean;
    notes?: string[];
    code?: string;
    message?: string;
    elapsedMs?: number;
}
export interface FetchPreviewResult {
    ok: boolean;
    url?: string;
    statusCode?: number;
    kind?: 'html' | 'text';
    content?: string;
    chars?: number;
    truncated?: boolean;
    code?: string;
    message?: string;
    elapsedMs?: number;
}
export declare function fetchStatus(signal?: AbortSignal): Promise<StatusResponse>;
export declare function fetchAdapters(signal?: AbortSignal): Promise<AdapterListResponse>;
export declare function probeSearch(adapter: string, config: JsonObject, signal?: AbortSignal): Promise<ProbeResult>;
export declare function previewSearch(adapter: string, query: string, config: JsonObject, signal?: AbortSignal): Promise<SearchPreviewResult>;
export declare function previewFetch(adapter: string, url: string, config: JsonObject, signal?: AbortSignal): Promise<FetchPreviewResult>;
export declare function clearCache(): Promise<{
    ok: boolean;
}>;
export declare function clearDiagnostics(): Promise<{
    ok: boolean;
}>;
export declare function decideOffer(sessionId: string, offerId: string, decision: 'allow' | 'keep-private'): Promise<{
    ok: boolean;
    reason?: string;
}>;
/** Stable default adapter manifest lookup. */
export declare function findManifest(list: readonly AdapterManifest[], id: string): AdapterManifest | undefined;
//# sourceMappingURL=api.d.ts.map