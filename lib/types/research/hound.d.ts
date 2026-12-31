/** External Hound MCP client. Hound stays pinned code, never a vendored port. */
import type { SearchResult } from '../core/types.ts';
export interface HoundCheck {
    ok: boolean;
    version?: string;
    error?: string;
}
export interface HoundSearchOptions {
    engines?: string[];
    maxResults?: number;
    command?: string;
    expectedVersion?: string;
    signal: AbortSignal;
}
export interface HoundSearchOutcome {
    result: SearchResult;
    blockedEngines: string[];
    usedEngines: string[];
}
/** Check the external Hound server and its reported version without touching model tools. */
export declare function checkHound(command: string, expectedVersion: string, signal: AbortSignal, timeoutMs?: number): Promise<HoundCheck>;
/** Run one keyless Hound search through the external MCP server. */
export declare function houndSearch(query: string, options: HoundSearchOptions): Promise<HoundSearchOutcome>;
//# sourceMappingURL=hound.d.ts.map