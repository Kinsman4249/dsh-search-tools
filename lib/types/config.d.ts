/** Plugin Config schema and current-value snapshot. */
import type { Volatile } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
import type { JsonObject } from './core/types.ts';
import type { ActivationConfig, FetchSection, ResearchConfig, SearchSection, StoredConfig } from './shared/defaults.ts';
export interface Config {
    search: Volatile<SearchSection>;
    fetch: Volatile<FetchSection>;
    research: Volatile<ResearchConfig>;
    activation: Volatile<ActivationConfig>;
}
export declare const Config: z<any>;
/** Take one plain snapshot at the start of an operation. */
export declare function snapshot(config: Config): StoredConfig;
/** Read one adapter's stored object. The adapter owns defaults and validation. */
export declare function adapterConfig(section: {
    adapter: string;
    adapters: Record<string, JsonObject>;
}, adapterId: string): JsonObject;
//# sourceMappingURL=config.d.ts.map