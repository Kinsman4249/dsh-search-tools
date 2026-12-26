/** Pure adapter/config helpers shared by the page and its tab components. */
import type { AdapterIssue, AdapterManifest, JsonObject } from '../core/types.ts';
export declare function adapterState(manifest: AdapterManifest, config: JsonObject | undefined): 'ready' | 'attention' | 'setup';
export declare function hasMeaningfulConfig(manifest: AdapterManifest, config: JsonObject): boolean;
export declare function validateAdapterConfig(manifest: AdapterManifest, config: JsonObject): readonly AdapterIssue[];
export declare function findManifest(list: readonly AdapterManifest[], id: string): AdapterManifest | undefined;
export declare function adapterConfig(section: {
    adapter: string;
    adapters: Record<string, JsonObject>;
}, id: string): JsonObject;
export declare function hasEnabledInstances(value: unknown): boolean;
export declare function isHttpUrl(value: string): boolean;
//# sourceMappingURL=settings-utils.d.ts.map