/**
 * One-request worker lifecycle shared by native adapters.
 *
 * A worker is created for one bounded operation and is terminated in every
 * settlement path: reply, error, caller abort, or timeout. The callback keeps
 * the native handle out of the host thread.
 */
export interface OneShotWorkerOptions {
    /** Hard deadline for the worker round-trip. */
    timeoutMs: number;
    signal?: AbortSignal;
    /** Built worker entry; production owns the path. */
    workerFile: URL | string;
    /** Human label used in error messages, for example `wire-http`. */
    label: string;
    timeoutCode: string;
    runtimeCode: string;
}
export declare function runOneShotWorker<TRequest, TResult>(request: TRequest, options: OneShotWorkerOptions): Promise<TResult>;
//# sourceMappingURL=one-shot-worker.d.ts.map