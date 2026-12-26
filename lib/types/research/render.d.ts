/** Model-facing Markdown for `web_research`. */
import type { ResearchValue } from './pipeline.ts';
export declare function renderResearch(value: ResearchValue): string;
/** Escape text used inside a Markdown link label or heading. */
export declare function escapeMarkdownText(value: string): string;
/** Keep a URL from terminating a Markdown destination early. */
export declare function escapeMarkdownUrl(value: string): string;
//# sourceMappingURL=render.d.ts.map