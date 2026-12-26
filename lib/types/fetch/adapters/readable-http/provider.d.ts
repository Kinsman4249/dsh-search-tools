/** Readable HTTP runtime: DSH's safe fetch plus lazy Readability extraction. */
import type { AdapterContext } from '../../../core/host-types.ts';
import type { FetchAdapterRuntime, FetchRequest, FetchResult, ProbeResult } from '../../../core/types.ts';
export declare class ReadableHttpRuntime implements FetchAdapterRuntime {
    private readonly ctx;
    private readonly getRawConfig;
    constructor(ctx: AdapterContext, getRawConfig: () => unknown);
    private config;
    available(): boolean;
    fetch(request: FetchRequest, signal?: AbortSignal): Promise<FetchResult>;
    probe(url: string, signal?: AbortSignal): Promise<ProbeResult>;
}
//# sourceMappingURL=provider.d.ts.map