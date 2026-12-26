/** Local browser-grade HTTP runtime with pinned egress, Readability, and PDF text. */
import type { AdapterContext } from '../../../core/host-types.ts';
import type { FetchAdapterRuntime, FetchRequest, FetchResult, ProbeResult } from '../../../core/types.ts';
import { type PublicAddressResolver } from '../../../shared/public-target.ts';
import { extractPdfText } from './pdf.ts';
import { runWireWorker } from './transport.ts';
export interface WireHttpRuntimeOptions {
    /** Test seam; production uses the system resolver. */
    resolver?: PublicAddressResolver;
    /** Test seam for the built worker file. */
    workerFile?: URL | string;
    /** Test seam; production runs the real one-request worker. */
    runWorker?: typeof runWireWorker;
    /** Test seam; production uses PDF.js. */
    extractPdf?: typeof extractPdfText;
}
export declare class WireHttpRuntime implements FetchAdapterRuntime {
    private readonly ctx;
    private readonly getRawConfig;
    private readonly options;
    constructor(ctx: AdapterContext, getRawConfig: () => unknown, options?: WireHttpRuntimeOptions);
    private config;
    available(): boolean;
    fetch(request: FetchRequest, signal?: AbortSignal): Promise<FetchResult>;
    probe(url: string, signal?: AbortSignal): Promise<ProbeResult>;
    private resultOf;
    private readableOf;
    private pdfOf;
}
//# sourceMappingURL=provider.d.ts.map