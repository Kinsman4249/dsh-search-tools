/** Model-facing contract for `web_research`, shared by the tool and settings preview. */
import type { ResearchConfig } from '../shared/defaults.ts';
export declare const RESEARCH_TOOL_NAME = "web_research";
export declare const RESEARCH_TOOL_DESCRIPTION = "Search the web privately first, recover dead links and alternate copies, and return readable page content in one call. Supply facet queries for thorough research. If private evidence stays thin, a card offers fan-out to Hound, public SearXNG, and APIs; do not use those sources without the user approving the card.";
/** Passed verbatim to `defineTool`; the preview uses the same names/descriptions. */
export declare const RESEARCH_TOOL_PARAMETERS: {
    readonly query: {
        readonly type: "string";
        readonly required: true;
        readonly description: "Search query.";
    };
    readonly queries: {
        readonly type: "array";
        readonly items: {
            readonly type: "string";
        };
        readonly description: "Optional facet or alternate phrasings searched privately in the same call.";
    };
    readonly max_results: {
        readonly type: "number";
        readonly description: "Number of sources to return (bounded by deployment config).";
    };
    readonly fetch_top: {
        readonly type: "number";
        readonly description: "Number of top results to fetch; 0 returns sources only.";
    };
    readonly max_chars: {
        readonly type: "number";
        readonly description: "Per-page character budget (bounded by deployment config).";
    };
};
export interface ResearchPromptParameter {
    name: string;
    type: 'string' | 'number' | 'string[]';
    required?: boolean;
    description: string;
    /** Default and ceiling shown to the user, derived from the current draft. */
    effective: string;
}
export interface ResearchPromptPreview {
    enabled: boolean;
    name: string;
    description: string;
    parameters: readonly ResearchPromptParameter[];
    limits: readonly string[];
    text: string;
}
/** Build the read-only preview from the same values that clamp the live tool. */
export declare function buildResearchPromptPreview(config: ResearchConfig): ResearchPromptPreview;
//# sourceMappingURL=prompt.d.ts.map