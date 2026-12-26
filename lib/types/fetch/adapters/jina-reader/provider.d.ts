/** Jina Reader runtime: POST one public URL to a Reader-compatible endpoint. */
import type { AdapterContext } from '../../../core/host-types.ts';
import type { FetchAdapterRuntime, FetchRequest, FetchResult, ProbeResult } from '../../../core/types.ts';
export declare class JinaReaderRuntime implements FetchAdapterRuntime {
    private readonly ctx;
    private readonly getRawConfig;
    constructor(ctx: AdapterContext, getRawConfig: () => unknown);
    private config;
    available(): boolean;
    fetch(request: FetchRequest, signal?: AbortSignal): Promise<FetchResult>;
    probe(url: string, signal?: AbortSignal): Promise<ProbeResult>;
    private headers;
    private resolveApiKey;
}
//# sourceMappingURL=provider.d.ts.map