/**
 * Worker-side request implementation.
 *
 * The handler is separated from the worker entry so it can be unit-tested with
 * a fake Impit constructor. It never sends cookies, authorization, or a
 * request body, and it never falls back to a different adapter.
 */
import type { WireWorkerFailure, WireWorkerRequest, WireWorkerResult } from './protocol.ts';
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
        redirect?: 'follow';
    }): Promise<ResponseLike>;
}
export interface ImpitModuleLike {
    Impit: new (options: Record<string, unknown>) => ClientLike;
}
export interface WireHandlerDeps {
    loadImpit?: () => Promise<ImpitModuleLike>;
}
export declare class WireWorkerFailureError extends Error {
    readonly code: string;
    constructor(code: string, message: string, options?: {
        cause?: unknown;
    });
}
export declare function runWireRequest(request: WireWorkerRequest, deps?: WireHandlerDeps): Promise<WireWorkerResult>;
/** Convert a thrown value into the structured worker failure shape. */
export declare function failureOf(error: unknown): WireWorkerFailure;
export {};
//# sourceMappingURL=worker-handler.d.ts.map