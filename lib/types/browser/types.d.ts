/** Optional Edge-in-a-VM bridge contract used by the research pipeline. */
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { SearchSource } from '../core/types.ts';
export interface BrowserFetchOutcome {
    status: 'ready' | 'challenge' | 'failed';
    content?: string;
    html?: string;
    title?: string;
    url?: string;
    vm?: string;
    screenshot?: string;
    error?: string;
}
export interface BrowserSearchOutcome {
    sources: SearchSource[];
    notes: string[];
}
export interface BrowserBridge {
    available(): boolean;
    fetch(url: string, signal: AbortSignal, agent?: Agent): Promise<BrowserFetchOutcome>;
    search(engine: 'google' | 'yandex' | 'baidu', query: string, signal: AbortSignal, agent?: Agent): Promise<BrowserSearchOutcome>;
    dispose?(): Promise<void>;
}
//# sourceMappingURL=types.d.ts.map