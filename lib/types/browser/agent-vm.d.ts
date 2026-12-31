/** Optional agent-vm Edge bridge. No Playwright, headless browser, or bundled skill code. */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { Config } from '../config.ts';
import type { BrowserBridge, BrowserFetchOutcome, BrowserSearchOutcome } from './types.ts';
export declare class AgentVmBrowser implements BrowserBridge {
    private readonly ctx;
    private readonly config;
    private readonly command;
    private readonly owned;
    private readonly workDir;
    constructor(ctx: Context, config: Config);
    available(): boolean;
    dispose(): Promise<void>;
    private run;
    private down;
    private keep;
    private preflight;
    private readPage;
    private screenshot;
    private solveChallenge;
    fetch(url: string, signal: AbortSignal, agent?: Agent): Promise<BrowserFetchOutcome>;
    search(engine: 'google' | 'yandex' | 'baidu', query: string, signal: AbortSignal, agent?: Agent): Promise<BrowserSearchOutcome>;
}
//# sourceMappingURL=agent-vm.d.ts.map