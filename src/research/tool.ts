/** The `web_research` model tool. */

import type { Context } from '@deepseek-ai/cordis'
import { defineTool } from '@deepseek-ai/dsh-tools'
import type { Config } from '../config.ts'
import { snapshot } from '../config.ts'
import type { JsonValue } from '../core/types.ts'
import { runResearch, researchMeta, type ResearchArgs, type ResearchValue } from './pipeline.ts'
import { RESEARCH_TOOL_DESCRIPTION, RESEARCH_TOOL_NAME, RESEARCH_TOOL_PARAMETERS } from './prompt.ts'
import { renderResearch } from './render.ts'
import type { ResearchRuntime } from './runtime.ts'

export { RESEARCH_TOOL_NAME } from './prompt.ts'

/** Register the tool. The caller owns the returned disposer. */
export function applyResearchTool(ctx: Context, config: Config, timeoutMs?: number, runtime?: ResearchRuntime): () => void {
  return ctx.tools.register(defineTool({
    name: RESEARCH_TOOL_NAME,
    description: RESEARCH_TOOL_DESCRIPTION,
    parameters: RESEARCH_TOOL_PARAMETERS,
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          query: { type: 'string', required: true },
          queries: { type: 'array', items: { type: 'string' } },
          sources: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                url: { type: 'string', required: true },
                title: { type: 'string' },
                snippet: { type: 'string' },
                publishedAt: { type: 'string' },
              },
            },
          },
          fetched: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                url: { type: 'string', required: true },
                title: { type: 'string' },
                content: { type: 'string', required: true },
                truncated: { type: 'boolean', required: true },
                error: { type: 'string' },
                provenance: { type: 'string' },
                snapshotAt: { type: 'string' },
              },
            },
          },
          truncated: { type: 'boolean', required: true },
          notes: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                kind: { type: 'string', required: true },
                message: { type: 'string', required: true },
                provider: { type: 'string' },
                url: { type: 'string' },
              },
            },
          },
          gaps: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                url: { type: 'string' },
                reason: { type: 'string', required: true },
                provider: { type: 'string' },
              },
            },
          },
          offer: {
            type: 'object',
            additionalProperties: false,
            properties: {
              available: { type: 'boolean', required: true },
              reason: { type: 'string' },
              stages: { type: 'array', items: { type: 'string' }, required: true },
            },
          },
          offerId: { type: 'string' },
          challenge: {
            type: 'object',
            additionalProperties: false,
            properties: {
              vm: { type: 'string', required: true },
              url: { type: 'string', required: true },
              status: { type: 'string', required: true },
              screenshot: { type: 'string' },
            },
          },
          stage: { type: 'string' },
        },
      },
      render: (_args, value) => [{ type: 'text', text: renderResearch(value as ResearchValue) }],
      presentationMeta: (_args, value) => researchMeta(value as ResearchValue) as JsonValue,
    },
    timeoutMs: timeoutMs ?? snapshot(config).research.timeoutMs,
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      return await runResearch(ctx, config, args as ResearchArgs, exec.signal, runtime, {}, exec.agent)
    },
  }))
}
