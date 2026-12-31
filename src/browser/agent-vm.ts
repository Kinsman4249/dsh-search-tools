/** Optional agent-vm Edge bridge. No Playwright, headless browser, or bundled skill code. */

import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { existsSync, readFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { load } from 'cheerio'
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { Config } from '../config.ts'
import { snapshot } from '../config.ts'
import type { BrowserBridge, BrowserFetchOutcome, BrowserSearchOutcome } from './types.ts'
import type { SearchSource } from '../core/types.ts'
import { assessResponse } from '../research/walls.ts'

const execFileAsync = promisify(execFile)
const SCRIPT_PATH = join(dirname(fileURLToPath(import.meta.url)), 'edge-reader.ps1')
const VM_TTL_MS = 10 * 60_000

function findExecutable(name: string): string | undefined {
  const paths = (process.env.PATH ?? '').split(process.platform === 'win32' ? ';' : ':')
  for (const dir of paths) {
    if (dir.length === 0) continue
    const candidate = join(dir, name)
    if (existsSync(candidate)) return candidate
  }
  return undefined
}

function psQuote(value: string): string {
  return `'${value.replace(/'/g, "''")}'`
}

export class AgentVmBrowser implements BrowserBridge {
  private readonly command: string | undefined
  private readonly owned = new Map<string, NodeJS.Timeout>()
  private readonly workDir: string

  constructor(private readonly ctx: Context, private readonly config: Config) {
    this.command = findExecutable('agent-vm')
    this.workDir = mkdtempSync(join(tmpdir(), 'dsh-search-browser-'))
  }

  available(): boolean {
    return snapshot(this.config).research.browser && this.command !== undefined && existsSync(SCRIPT_PATH)
  }

  async dispose(): Promise<void> {
    for (const [vm, timer] of this.owned) {
      clearTimeout(timer)
      await this.down(vm).catch(() => undefined)
    }
    this.owned.clear()
  }

  private async run(args: string[], timeoutMs: number, signal?: AbortSignal): Promise<string> {
    if (this.command === undefined) throw new Error('agent-vm is not installed')
    const result = await execFileAsync(this.command, args, {
      timeout: timeoutMs,
      maxBuffer: 20 * 1024 * 1024,
      windowsHide: true,
      ...(signal === undefined ? {} : { signal }),
    })
    return result.stdout
  }

  private async down(vm: string): Promise<void> {
    if (this.command === undefined) return
    const timer = this.owned.get(vm)
    if (timer !== undefined) clearTimeout(timer)
    this.owned.delete(vm)
    await this.run(['down', vm, '--delete'], 60_000).catch(() => undefined)
  }

  private keep(vm: string): void {
    const timer = setTimeout(() => { void this.down(vm) }, VM_TTL_MS)
    timer.unref?.()
    this.owned.set(vm, timer)
  }

  private async preflight(vm: string, signal: AbortSignal): Promise<void> {
    const state = snapshot(this.config)
    if (!state.research.browserVpnCheck) return
    const host = await (await fetch('https://api.ipify.org', { signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]) })).text()
    const guest = (await this.run(['exec', vm, '--', 'curl.exe -4 -fsS --max-time 8 https://api.ipify.org'], 15_000, signal)).trim()
    if (host.trim().length === 0 || guest.length === 0 || host.trim() !== guest) {
      throw new Error(`VM egress mismatch (host ${host.trim() || 'unknown'}, VM ${guest || 'unknown'})`)
    }
  }

  private async readPage(vm: string, url: string, mode: 'launch' | 'read', signal: AbortSignal): Promise<{ title: string; url: string; text: string; html: string }> {
    const out = 'C:\\Users\\ci\\dsh-edge-out.json'
    const guestScript = 'C:\\Users\\ci\\dsh-edge-reader.ps1'
    if (mode === 'launch') {
      await this.run(['cp', vm, SCRIPT_PATH, `:${guestScript}`], 30_000, signal)
    }
    const command = `powershell -NoProfile -ExecutionPolicy Bypass -File ${guestScript} -Url ${psQuote(url)} -OutFile ${out} -Mode ${mode}`
    await this.run(['exec', vm, '--desktop', '--', command], 60_000, signal)
    const raw = await this.run(['exec', vm, '--', `Get-Content -Raw -Encoding UTF8 ${out}`], 15_000, signal)
    const parsed = JSON.parse(raw) as { title?: string; url?: string; text?: string; html?: string }
    return { title: parsed.title ?? url, url: parsed.url ?? url, text: parsed.text ?? '', html: parsed.html ?? '' }
  }

  private async screenshot(vm: string, signal: AbortSignal): Promise<string | undefined> {
    const path = join(this.workDir, `${randomUUID()}.png`)
    try {
      await this.run(['screenshot', vm, path], 20_000, signal)
      return existsSync(path) ? path : undefined
    } catch {
      return undefined
    }
  }

  private async solveChallenge(vm: string, url: string, screenshot: string | undefined, signal: AbortSignal, agent?: Agent): Promise<boolean> {
    if (agent === undefined || screenshot === undefined) return false
    const attachments = this.ctx.get('attachments') as unknown as {
      admitPromptContent?: (parts: Array<Record<string, unknown>>) => Promise<Array<Record<string, unknown>>>
    } | undefined
    const subagents = this.ctx.get('subagents') as unknown as {
      startActivation?: (spec: Record<string, unknown>) => Promise<{ result: Promise<{ output: Array<Record<string, unknown>> }>; dispose(): Promise<void> }>
    } | undefined
    if (attachments?.admitPromptContent === undefined || subagents?.startActivation === undefined) return false
    const state = snapshot(this.config)
    const base64 = readFileSync(screenshot).toString('base64')
    const text = [
      `A disposable Windows VM (${vm}) has an Edge GUI page waiting at ${url}.`,
      'Load the agent-vm skill if available. Use agent-vm tools or CLI (agent-vm screenshot/ui/click/type/key) to inspect and try simple Turnstile, reCAPTCHA, hCaptcha, or archive.ph challenges.',
      'Do not enter credentials, accept legal or financial terms, create accounts, or evade an abuse ban. Stop if the challenge is not realistically solvable.',
      'Report what you did and whether the challenge appears solved. Do not close the VM.',
    ].join('\n')
    let parts: Array<Record<string, unknown>>
    try {
      parts = await attachments.admitPromptContent([
        { type: 'text', text },
        { type: 'image', mediaType: 'image/png', data: base64, name: 'challenge.png' },
      ])
    } catch {
      return false
    }
    const blocks = parts.map(part => part.type === 'image'
      ? { type: 'image', attachment: part.attachment }
      : { type: 'text', text: part.text })
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), state.research.stage3TimeoutMs)
    timer.unref?.()
    let activation: { result: Promise<unknown>; dispose(): Promise<void> } | undefined
    try {
      activation = await subagents.startActivation({
        provider: 'spawn',
        label: 'browser challenge solver',
        prompt: blocks,
        parent: agent,
        signal: AbortSignal.any([signal, controller.signal]),
        delivery: 'caller',
        ...(state.research.captchaProvider.length > 0 && state.research.captchaModel.length > 0
          ? { agentOptions: { provider: state.research.captchaProvider, model: state.research.captchaModel } }
          : {}),
      })
      await activation.result
      return true
    } catch {
      return false
    } finally {
      clearTimeout(timer)
      await activation?.dispose().catch(() => undefined)
    }
  }

  async fetch(url: string, signal: AbortSignal, agent?: Agent): Promise<BrowserFetchOutcome> {
    if (!this.available()) return { status: 'failed', error: 'Edge VM bridge is disabled or agent-vm is unavailable.' }
    const vm = `dsh-search-${randomUUID().slice(0, 8)}`
    let keepVm = false
    try {
      await this.run(['up', vm, '--os', 'windows'], 120_000, signal)
      await this.preflight(vm, signal)
      const page = await this.readPage(vm, url, 'launch', signal)
      const assessment = assessResponse(200, page.html || page.text, 'text/html')
      if (assessment.challenge || assessment.kind !== 'none') {
        const screenshot = await this.screenshot(vm, signal)
        const solved = await this.solveChallenge(vm, url, screenshot, signal, agent)
        if (solved) {
          const after = await this.readPage(vm, url, 'read', signal)
          const check = assessResponse(200, after.html || after.text, 'text/html')
          if (!check.challenge && check.kind === 'none') {
            return { status: 'ready', content: after.text, html: after.html, title: after.title, url: after.url }
          }
        }
        keepVm = true
        this.keep(vm)
        return { status: 'challenge', vm, url: page.url, ...(screenshot === undefined ? {} : { screenshot }), title: page.title, html: page.html }
      }
      return { status: 'ready', content: page.text, html: page.html, title: page.title, url: page.url }
    } catch (error) {
      return { status: 'failed', error: error instanceof Error ? error.message : String(error) }
    } finally {
      if (!keepVm) await this.down(vm)
    }
  }

  async search(engine: 'google' | 'yandex' | 'baidu', query: string, signal: AbortSignal, agent?: Agent): Promise<BrowserSearchOutcome> {
    const urls: Record<typeof engine, string> = {
      google: `https://www.google.com/search?q=${encodeURIComponent(query)}`,
      yandex: `https://yandex.com/search/?text=${encodeURIComponent(query)}`,
      baidu: `https://www.baidu.com/s?wd=${encodeURIComponent(query)}`,
    }
    const outcome = await this.fetch(urls[engine], signal, agent)
    if (outcome.status !== 'ready' || outcome.html === undefined) {
      return { sources: [], notes: [`${engine} via Edge: ${outcome.status}${outcome.error === undefined ? '' : ` (${outcome.error})`}`] }
    }
    const $ = load(outcome.html)
    const seen = new Set<string>()
    const sources: SearchSource[] = []
    $('a[href^="http"]').each((_, el) => {
      const href = $(el).attr('href')
      const title = $(el).text().trim()
      if (href === undefined || title.length === 0 || seen.has(href)) return
      if (/google\.com|yandex\.|baidu\.com|accounts\.|policies\./i.test(href)) return
      seen.add(href)
      if (sources.length < 10) sources.push({ url: href, title: title.slice(0, 200) })
    })
    return { sources, notes: [`${engine} via Edge returned ${sources.length} links`] }
  }
}
