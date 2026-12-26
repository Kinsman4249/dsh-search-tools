/** Host entry: stable providers, adapter registry, research tool, settings routes. */
import type { Context } from '@deepseek-ai/cordis';
import { Config, type Config as ConfigShape } from './config.ts';
export { Config };
export type { ConfigShape };
export { SEARCH_PROVIDER_ID, FETCH_PROVIDER_ID } from './core/dispatchers.ts';
/** Cordis plugin name. */
export declare const name = "dsh-search-tools";
/** The Web capability seam. Routes and tools are optional children. */
export declare const inject: string[];
export declare function apply(ctx: Context, config: ConfigShape): void;
//# sourceMappingURL=index.d.ts.map