/** Staged private-first research pipeline with lateral recovery and fan-out. */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { Config } from '../config.ts';
import type { ResearchRuntime } from './runtime.ts';
import type { ResearchArgs, ResearchRunOptions, ResearchValue } from './types.ts';
export type { ResearchArgs, FetchedPage, ResearchValue } from './types.ts';
/** Public entry. `runtime` selects the staged pipeline; absent keeps legacy behavior. */
export declare function runResearch(ctx: Context, config: Config, args: ResearchArgs, signal: AbortSignal, runtime?: ResearchRuntime, options?: ResearchRunOptions, agent?: Agent): Promise<ResearchValue>;
export declare function researchMeta(value: ResearchValue): Record<string, unknown>;
//# sourceMappingURL=pipeline.d.ts.map