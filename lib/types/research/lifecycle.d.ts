/** Serialize research-tool registration against live config changes. */
import type { Context } from '@deepseek-ai/cordis';
import { type Config } from '../config.ts';
import { applyResearchTool } from './tool.ts';
import type { ResearchRuntime } from './runtime.ts';
export interface ResearchToolSync {
    /** Queue a reconciliation; resolves after this generation has settled. */
    sync: () => Promise<void>;
    /** True only while the tool effect is actually registered. */
    registered: () => boolean;
}
export declare function createResearchToolSync(ctx: Context, config: Config, applyTool?: typeof applyResearchTool, runtime?: ResearchRuntime): ResearchToolSync;
//# sourceMappingURL=lifecycle.d.ts.map