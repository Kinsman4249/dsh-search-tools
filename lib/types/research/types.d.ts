/** Shared result vocabulary for the deep-research pipeline and its UI card. */
import type { SearchSource } from '../core/types.ts';
export interface ResearchArgs {
    query: string;
    /** Optional facet or alternate phrasings supplied by the caller. */
    queries?: string[];
    max_results?: number;
    fetch_top?: number;
    max_chars?: number;
}
export interface FetchedPage {
    url: string;
    title?: string;
    content: string;
    truncated: boolean;
    error?: string;
    /** Where the content came from when it was not the live URL. */
    provenance?: string;
    /** Snapshot date for archived content, so stale answers are not passed off as current. */
    snapshotAt?: string;
}
export type ResearchNoteKind = 'rate_limit' | 'wall' | 'dead' | 'fallback' | 'provider' | 'archive' | 'dataset' | 'scholarly' | 'stage' | 'captcha' | 'timeout';
export interface ResearchNote {
    kind: ResearchNoteKind;
    message: string;
    provider?: string;
    url?: string;
}
export interface ResearchGap {
    url?: string;
    reason: string;
    provider?: string;
}
export interface ResearchOffer {
    available: boolean;
    reason?: string;
    /** Human-readable stages covered by the fan-out consent. */
    stages: string[];
}
export interface ChallengeInfo {
    vm: string;
    url: string;
    status: 'solved' | 'failed' | 'handoff';
    screenshot?: string;
}
export type ResearchStage = 'private' | 'fanout';
export interface ResearchValue {
    query: string;
    sources: SearchSource[];
    fetched: FetchedPage[];
    truncated: boolean;
    notes?: ResearchNote[];
    gaps?: ResearchGap[];
    offer?: ResearchOffer;
    /** UI-only token. Renderers must never print it to the model. */
    offerId?: string;
    challenge?: ChallengeInfo;
    stage?: ResearchStage;
}
/** Internal execution options used by the tool and the approved-fanout route. */
export interface ResearchRunOptions {
    /** `fanout` skips Stage 1 and runs Stage 2, then Stage 3 only if needed. */
    mode?: 'auto' | 'fanout';
    /** Stage 3 is allowed only after a fan-out consent (or explicit test opt-in). */
    allowStage3?: boolean;
    /** A fan-out run must not create another offer. */
    suppressOffer?: boolean;
}
//# sourceMappingURL=types.d.ts.map