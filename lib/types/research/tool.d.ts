/** The `web_research` model tool. */
import type { Context } from '@deepseek-ai/cordis';
import type { Config } from '../config.ts';
import type { ResearchRuntime } from './runtime.ts';
export { RESEARCH_TOOL_NAME } from './prompt.ts';
/** Register the tool. The caller owns the returned disposer. */
export declare function applyResearchTool(ctx: Context, config: Config, timeoutMs?: number, runtime?: ResearchRuntime): () => void;
//# sourceMappingURL=tool.d.ts.map