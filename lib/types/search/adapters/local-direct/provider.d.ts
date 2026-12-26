/** Local-direct search runtime: fixed engines, per-engine workers, fusion, cache, gates, retries, probe. */
import type { AdapterContext } from '../../../core/host-types.ts';
import type { CacheStats, ProbeResult, SearchAdapterRuntime, SearchRequest, SearchResult } from '../../../core/types.ts';
import { runLocalDirectWorker } from './transport.ts';
export interface LocalDirectRuntimeOptions {
    /** Test seam for the built worker file. */
    workerFile?: URL | string;
    /** Test seam; production runs the real worker. */
    runWorker?: typeof runLocalDirectWorker;
}
export declare class LocalDirectRuntime implements SearchAdapterRuntime {
    private readonly ctx;
    private readonly getRawConfig;
    private readonly options;
    private cache;
    private cacheMax;
    private cacheTtl;
    private hits;
    private misses;
    constructor(ctx: AdapterContext, getRawConfig: () => unknown, options?: LocalDirectRuntimeOptions);
    private config;
    private cacheFor;
    available(): boolean;
    search(request: SearchRequest, signal?: AbortSignal): Promise<SearchResult>;
    probe(signal?: AbortSignal): Promise<ProbeResult>;
    clearCache(): void;
    cacheStats(): CacheStats;
    private execute;
    /**
     * One worker per engine. A hanging/failing engine settles its own state and
     * cannot discard another engine's already-successful result.
     */
    private runEngine;
    private evaluateTarget;
    private waitForEngineGate;
    private sleep;
}
//# sourceMappingURL=provider.d.ts.map