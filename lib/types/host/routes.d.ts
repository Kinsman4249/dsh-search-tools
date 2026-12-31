/**
 * Authenticated settings routes. Current DSH hosts admit them through
 * WebServer's `auth: 'required'` policy; older hosts still use Connection's
 * legacy request fence, which remains as a compatibility check.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Config } from '../config.ts';
import type { FetchDispatcher, SearchDispatcher } from '../core/dispatchers.ts';
import type { SearchToolsService } from '../core/service.ts';
import type { Diagnostics } from '../core/diagnostics.ts';
import type { StatusResponse } from '../core/types.ts';
export interface RouteDeps {
    config: Config;
    search: SearchDispatcher;
    fetch: FetchDispatcher;
    adapters: SearchToolsService;
    diagnostics: Diagnostics;
    /** True only while the `web_research` tool is actually registered. */
    researchRegistered?: () => boolean;
    /** User-only fan-out decision. Starts the approved background run when allowed. */
    acceptOffer?: (sessionId: string, offerId: string, decision: 'allow' | 'keep-private') => Promise<{
        ok: boolean;
        reason?: string;
    }>;
}
export declare function registerRoutes(ctx: Context, deps: RouteDeps): void;
/**
 * The fetch preview route must outlive the adapter's own timeout. Jina Reader
 * can wait up to 180s; the route signal adds five seconds of host overhead and
 * never exceeds 190s. Missing or malformed drafts keep the historical defaults.
 */
export declare function fetchPreviewTimeoutMs(config: unknown): number;
/** Fetch probe timeout: same draft-aware rule with a 30s floor for Jina's default. */
export declare function fetchProbeTimeoutMs(config: unknown): number;
/**
 * Search probe/preview must outlive the adapter's own deadline. Local Direct
 * allows 60s and SearXNG allows 300s; the outer route signal gets the same
 * small overhead as fetch and a hard cap so a bad draft cannot hang the route.
 */
export declare function searchProbeTimeoutMs(config: unknown): number;
export declare function searchPreviewTimeoutMs(config: unknown): number;
/** Build the same payload the wire route returns; exported for contract tests. */
export declare function buildStatus(ctx: Context, deps: RouteDeps): Promise<StatusResponse>;
//# sourceMappingURL=routes.d.ts.map