/** One-shot worker transport for local-direct search rounds. */
import type { LocalDirectWorkerRequest, LocalDirectWorkerResult } from './protocol.ts';
export interface LocalDirectTransportOptions {
    timeoutMs: number;
    signal?: AbortSignal;
    /** Test seam; production resolves the built `lib/local-direct-worker.js`. */
    workerFile?: URL | string;
}
export declare function runLocalDirectWorker(request: LocalDirectWorkerRequest, options: LocalDirectTransportOptions): Promise<LocalDirectWorkerResult>;
//# sourceMappingURL=transport.d.ts.map