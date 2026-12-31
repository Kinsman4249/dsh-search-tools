/** External Hound MCP client. Hound stays pinned code, never a vendored port. */

import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import type { SearchResult, SearchSource } from '../core/types.ts'

const PROTOCOL_VERSION = '2024-11-05'
const CLIENT_VERSION = '0.1.11'

interface Pending {
  resolve: (value: unknown) => void
  reject: (reason: Error) => void
  timer?: NodeJS.Timeout
}

interface RpcMessage {
  jsonrpc?: string
  id?: number | string
  method?: string
  params?: unknown
  result?: unknown
  error?: { code?: number; message?: string }
}

export interface HoundCheck {
  ok: boolean
  version?: string
  error?: string
}

export interface HoundSearchOptions {
  engines?: string[]
  maxResults?: number
  command?: string
  expectedVersion?: string
  signal: AbortSignal
}

export interface HoundSearchOutcome {
  result: SearchResult
  blockedEngines: string[]
  usedEngines: string[]
}

/** Minimal line-delimited JSON-RPC client for one short-lived stdio MCP server. */
class McpSession {
  private readonly child: ChildProcessWithoutNullStreams
  private readonly pending = new Map<number | string, Pending>()
  private buffer = ''
  private nextId = 1
  private closed = false

  constructor(command: string, signal: AbortSignal) {
    this.child = spawn(command, [], {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: process.env,
      windowsHide: true,
    })
    this.child.stdout.setEncoding('utf8')
    this.child.stdout.on('data', (chunk: string) => this.onData(chunk))
    this.child.stderr.on('data', () => { /* Hound logs stay out of protocol data. */ })
    this.child.on('error', error => this.failAll(error))
    this.child.on('exit', (code, signal) => {
      if (!this.closed) this.failAll(new Error(`Hound MCP exited (${code ?? signal ?? 'unknown'})`))
    })
    signal.addEventListener('abort', () => {
      this.close()
      this.failAll(new Error('Hound MCP call aborted'))
    }, { once: true })
  }

  private onData(chunk: string): void {
    this.buffer += chunk
    for (;;) {
      const newline = this.buffer.indexOf('\n')
      if (newline < 0) break
      const line = this.buffer.slice(0, newline).trim()
      this.buffer = this.buffer.slice(newline + 1)
      if (line.length === 0) continue
      let message: RpcMessage
      try {
        message = JSON.parse(line) as RpcMessage
      } catch {
        continue
      }
      if (message.id === undefined) continue
      const pending = this.pending.get(message.id)
      if (pending === undefined) continue
      this.pending.delete(message.id)
      if (pending.timer !== undefined) clearTimeout(pending.timer)
      if (message.error !== undefined) pending.reject(new Error(message.error.message ?? 'MCP error'))
      else pending.resolve(message.result)
    }
  }

  private failAll(error: Error): void {
    for (const pending of this.pending.values()) {
      if (pending.timer !== undefined) clearTimeout(pending.timer)
      pending.reject(error)
    }
    this.pending.clear()
  }

  request(method: string, params: unknown, timeoutMs: number): Promise<unknown> {
    const id = this.nextId++
    const line = JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(`Hound MCP ${method} timed out`))
      }, timeoutMs)
      timer.unref?.()
      this.pending.set(id, { resolve, reject, timer })
      try {
        this.child.stdin.write(line)
      } catch (error) {
        this.pending.delete(id)
        clearTimeout(timer)
        reject(error instanceof Error ? error : new Error(String(error)))
      }
    })
  }

  notify(method: string, params?: unknown): void {
    try {
      this.child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, ...(params === undefined ? {} : { params }) }) + '\n')
    } catch {
      // A closed server is handled by the next request's rejection.
    }
  }

  async initialize(timeoutMs: number): Promise<void> {
    await this.request('initialize', {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'dsh-search-tools', version: CLIENT_VERSION },
    }, timeoutMs)
    this.notify('notifications/initialized')
  }

  async callTool(name: string, args: Record<string, unknown>, timeoutMs: number): Promise<unknown> {
    const result = await this.request('tools/call', { name, arguments: args }, timeoutMs) as {
      isError?: boolean
      content?: Array<{ type?: string; text?: string }>
      structuredContent?: unknown
    }
    if (result.isError === true) throw new Error(result.content?.[0]?.text ?? 'Hound tool failed')
    if (result.structuredContent !== undefined) return result.structuredContent
    const text = result.content?.find(block => block.type === 'text')?.text
    if (text === undefined) return undefined
    return JSON.parse(text)
  }

  close(): void {
    this.closed = true
    try {
      this.child.stdin.end()
    } catch {
      // ignore
    }
    try {
      this.child.kill()
    } catch {
      // ignore
    }
  }
}

/** Check the external Hound server and its reported version without touching model tools. */
export async function checkHound(
  command: string,
  expectedVersion: string,
  signal: AbortSignal,
  timeoutMs = 8_000,
): Promise<HoundCheck> {
  let session: McpSession | undefined
  try {
    session = new McpSession(command, signal)
    await session.initialize(timeoutMs)
    const result = await session.callTool('version', {}, timeoutMs) as { version?: string; current_version?: string; error?: string }
    const version = result?.version ?? result?.current_version
    if (version === undefined) return { ok: false, error: 'Hound did not report a version.' }
    return version === expectedVersion
      ? { ok: true, version }
      : { ok: false, version, error: `Expected Hound ${expectedVersion}, found ${version}.` }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) }
  } finally {
    session?.close()
  }
}

/** Run one keyless Hound search through the external MCP server. */
export async function houndSearch(
  query: string,
  options: HoundSearchOptions,
): Promise<HoundSearchOutcome> {
  const command = options.command ?? 'hound'
  const session = new McpSession(command, options.signal)
  try {
    await session.initialize(8_000)
    const args: Record<string, unknown> = {
      query,
      options: {
        ...(options.engines === undefined ? {} : { engines: options.engines }),
        ...(options.maxResults === undefined ? {} : { max_results: options.maxResults }),
        cache_ttl: 300,
      },
    }
    const raw = await session.callTool('mcp_smart_search', args, 25_000) as {
      results?: Array<{ url?: string; title?: string; snippet?: string; publishedAt?: string }>
      engine_blocked?: string[]
      engines_used?: string[]
      error?: string
    }
    if (typeof raw?.error === 'string' && raw.error.length > 0) throw new Error(raw.error)
    const sources: SearchSource[] = (raw?.results ?? []).flatMap(item => {
      if (typeof item.url !== 'string' || !/^https?:\/\//i.test(item.url)) return []
      return [{
        url: item.url,
        ...(typeof item.title === 'string' ? { title: item.title } : {}),
        ...(typeof item.snippet === 'string' ? { snippet: item.snippet } : {}),
        ...(typeof item.publishedAt === 'string' ? { publishedAt: item.publishedAt } : {}),
      }]
    })
    return {
      result: { sources, truncated: (raw?.results?.length ?? 0) >= (options.maxResults ?? 6) },
      blockedEngines: raw?.engine_blocked ?? [],
      usedEngines: raw?.engines_used ?? [],
    }
  } finally {
    session.close()
  }
}
