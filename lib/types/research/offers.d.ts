/** In-memory, session-scoped fan-out offers with one-time consent. */
import type { ResearchArgs } from './types.ts';
export type OfferStatus = 'pending' | 'approved' | 'refused' | 'running' | 'done';
export type OfferDecision = 'allow' | 'keep-private';
export interface OfferRecord {
    id: string;
    sessionId: string;
    query: string;
    args: ResearchArgs;
    createdAt: number;
    expiresAt: number;
    status: OfferStatus;
    stage3Approved: boolean;
}
export interface OfferDecisionResult {
    ok: boolean;
    reason?: string;
    offer?: OfferRecord;
}
export declare class OfferStore {
    private readonly now;
    private readonly offers;
    constructor(now?: () => number);
    create(sessionId: string, args: ResearchArgs, stage3Approved: boolean): OfferRecord;
    get(id: string): OfferRecord | undefined;
    /** User-only decision. An unanswered or expired offer is never treated as consent. */
    decide(id: string, sessionId: string, decision: OfferDecision): OfferDecisionResult;
    /** Atomically move an approved offer into its one background run. */
    claim(id: string, sessionId: string): OfferDecisionResult;
    finish(id: string): void;
    private prune;
}
//# sourceMappingURL=offers.d.ts.map