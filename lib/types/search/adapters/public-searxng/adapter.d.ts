/** Wide-net public SearXNG pool with privacy-signal ranking and cooldowns. */
import type { SearchAdapter } from '../../../core/host-types.ts';
import { type PublicSearxngConfig } from './schema.ts';
interface InstanceEntry {
    url?: string;
    analytics?: boolean;
    comments?: string[];
    http?: {
        status_code?: number;
        grade?: string;
    };
    tls?: {
        grade?: string;
    };
    network_type?: string;
    uptime?: {
        day?: number;
        week?: number;
        month?: number;
        year?: number;
    } | number;
    timing?: {
        search?: {
            success_percentage?: number;
            working_engines?: number;
        };
    };
    version?: string;
    git_url?: string;
    html?: {
        resources?: Record<string, Record<string, unknown>>;
    };
}
interface Feed {
    instances?: Record<string, InstanceEntry>;
}
interface PoolInstance {
    url: string;
    score: number;
    privacyNote: string;
}
/** Transparent score used for ordering. Privacy-policy signals are preferences, not proof. */
export declare function scoreInstance(entry: InstanceEntry): number;
/** Turn the feed into a sorted, healthy pool. */
export declare function buildPool(feed: Feed, config: PublicSearxngConfig): PoolInstance[];
export declare const publicSearxngAdapter: SearchAdapter;
export {};
//# sourceMappingURL=adapter.d.ts.map