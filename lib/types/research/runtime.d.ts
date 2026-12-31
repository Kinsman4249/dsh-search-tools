/** Host wiring passed to the research pipeline. */
import type { Context } from '@deepseek-ai/cordis';
import type { Config } from '../config.ts';
import type { SearchDispatcher, FetchDispatcher } from '../core/dispatchers.ts';
import type { SearchToolsService } from '../core/service.ts';
import type { BrowserBridge } from '../browser/types.ts';
import type { OfferStore } from './offers.ts';
export interface ResearchRuntime {
    ctx: Context;
    config: Config;
    search: SearchDispatcher;
    fetch: FetchDispatcher;
    adapters: SearchToolsService;
    offers: OfferStore;
    browser?: BrowserBridge;
}
//# sourceMappingURL=runtime.d.ts.map