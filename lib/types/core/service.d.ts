/** Adapter registries and the `ctx.searchTools` extension service. */
import { Service, type Context } from '@deepseek-ai/cordis';
import type { FetchAdapter, SearchAdapter } from './host-types.ts';
import type { AdapterListResponse, AdapterManifest } from './types.ts';
interface HasManifest {
    readonly manifest: AdapterManifest;
}
/** A small id-keyed registry; duplicate ids are configuration errors. */
export declare class AdapterRegistry<T extends HasManifest> {
    private readonly map;
    /** Register one adapter; returns a disposer. */
    add(adapter: T): () => void;
    get(id: string): T | undefined;
    list(): T[];
    clear(): void;
}
/**
 * The extension seam: `ctx.searchTools.registerSearchAdapter(adapter)`.
 * Adapter packages depend on this service, not on the settings page.
 */
export declare class SearchToolsService extends Service {
    private readonly search;
    private readonly fetch;
    constructor(ctx: Context);
    /** Register a search backend. Wrap the returned disposer in the caller's `ctx.effect`. */
    registerSearchAdapter(adapter: SearchAdapter): () => void;
    /** Register a fetch backend. Wrap the returned disposer in the caller's `ctx.effect`. */
    registerFetchAdapter(adapter: FetchAdapter): () => void;
    getSearchAdapter(id: string): SearchAdapter | undefined;
    getFetchAdapter(id: string): FetchAdapter | undefined;
    listAdapters(): AdapterListResponse;
}
declare module '@deepseek-ai/cordis' {
    interface Context {
        /** Adapter registry owned by dsh-search-tools. */
        searchTools: SearchToolsService;
    }
}
export {};
//# sourceMappingURL=service.d.ts.map