/**
 * Worker-side local-direct requests.
 *
 * One Impit client performs the fixed engine requests. A per-engine timeout,
 * HTTP error, or oversized body becomes result data so the other engine can
 * still succeed; only a missing native runtime is fatal.
 */
import type { LocalDirectWorkerRequest, LocalDirectWorkerResult } from './protocol.ts';
interface ResponseLike {
    status: number;
    url: string;
    headers: {
        get(name: string): string | null;
        [Symbol.iterator](): IterableIterator<[string, string]>;
    };
    body: ReadableStream<Uint8Array> | null;
}
interface ClientLike {
    fetch(url: string, init?: {
        method?: string;
        headers?: Record<string, string>;
        redirect?: 'manual';
        timeout?: number;
    }): Promise<ResponseLike>;
}
export interface LocalDirectImpitModuleLike {
    Impit: new (options: Record<string, unknown>) => ClientLike;
}
export interface LocalDirectHandlerDeps {
    loadImpit?: () => Promise<LocalDirectImpitModuleLike>;
}
export declare class LocalDirectWorkerFailureError extends Error {
    readonly code: string;
    constructor(code: string, message: string, options?: {
        cause?: unknown;
    });
}
export declare function runLocalDirectRequest(request: LocalDirectWorkerRequest, deps?: LocalDirectHandlerDeps): Promise<LocalDirectWorkerResult>;
export declare function failureOf(error: unknown): {
    code: string;
    message: string;
};
export {};
//# sourceMappingURL=worker-handler.d.ts.map