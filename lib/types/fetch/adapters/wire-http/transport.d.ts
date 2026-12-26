/**
 * One-request wire transport.
 *
 * `impit`'s native client has no close/dispose API. A worker per request gives
 * deterministic cleanup even when the caller aborts or the request fails: the
 * main thread terminates the worker in `finally`, so no native client or
 * socket can survive into the next fetch.
 */
import type { WireWorkerRequest, WireWorkerResult } from './protocol.ts';
export interface WireTransportOptions {
    timeoutMs: number;
    signal?: AbortSignal;
    /** Test seam; production resolves the built `lib/wire-worker.js`. */
    workerFile?: URL | string;
}
export declare function runWireWorker(request: WireWorkerRequest, options: WireTransportOptions): Promise<WireWorkerResult>;
//# sourceMappingURL=transport.d.ts.map