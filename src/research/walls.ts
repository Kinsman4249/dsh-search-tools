/** Classify dead links, rate limits, and bot walls from a fetch response body. */

export type WallKind =
  | 'none'
  | 'dead'
  | 'rate-limit'
  | 'cloudflare-iuam'
  | 'turnstile'
  | 'cloudflare-waf'
  | 'recaptcha-v2'
  | 'recaptcha-v3'
  | 'hcaptcha'
  | 'js-shell'
  | 'bot-detect'

export interface WallAssessment {
  kind: WallKind
  dead: boolean
  rateLimited: boolean
  challenge: boolean
  message?: string
}

const CLOUDFLARE_MARKERS = [
  'just a moment',
  'challenge-platform',
  'cf-chl',
  'cf_chl_opt',
  'cf-ray',
  'checking your browser',
]

/** Assess one HTTP response. Content markers are checked only when the body is non-empty. */
export function assessResponse(statusCode: number, body: string, contentType = ''): WallAssessment {
  const lower = body.slice(0, 200_000).toLowerCase()
  const html = contentType.includes('html') || lower.includes('<html') || lower.includes('<!doctype')

  if (statusCode === 404 || statusCode === 410 || statusCode === 451) {
    return { kind: 'dead', dead: true, rateLimited: false, challenge: false, message: `HTTP ${statusCode}` }
  }
  if (statusCode === 429) {
    return { kind: 'rate-limit', dead: false, rateLimited: true, challenge: false, message: 'HTTP 429 rate limit' }
  }

  if (html && /challenges\.cloudflare\.com|cf-turnstile|turnstile/i.test(lower) && /0x4aaaaaa|sitekey|turnstile/i.test(lower)) {
    return { kind: 'turnstile', dead: false, rateLimited: false, challenge: true, message: 'Cloudflare Turnstile challenge' }
  }
  if (html && /google\.com\/recaptcha\/api2\/(anchor|bframe)|g-recaptcha|recaptcha\/api\.js/i.test(lower)) {
    const kind = /g-recaptcha|api2\/anchor|bframe/i.test(lower) ? 'recaptcha-v2' : 'recaptcha-v3'
    return { kind, dead: false, rateLimited: false, challenge: true, message: 'Google reCAPTCHA challenge' }
  }
  if (html && /hcaptcha\.com|h-captcha/i.test(lower)) {
    return { kind: 'hcaptcha', dead: false, rateLimited: false, challenge: true, message: 'hCaptcha challenge' }
  }
  if (html && CLOUDFLARE_MARKERS.some(marker => lower.includes(marker)) && /cloudflare|challenge|cf-chl/i.test(lower)) {
    return { kind: 'cloudflare-iuam', dead: false, rateLimited: false, challenge: true, message: 'Cloudflare interstitial challenge' }
  }
  if (statusCode === 403 && html && /cloudflare|cf-ray|waf/i.test(lower)) {
    return { kind: 'cloudflare-waf', dead: false, rateLimited: false, challenge: false, message: 'Cloudflare WAF/TLS block' }
  }

  if (html && isJavaScriptShell(lower)) {
    return { kind: 'js-shell', dead: false, rateLimited: false, challenge: true, message: 'JavaScript-only shell' }
  }
  if (statusCode === 403) {
    return { kind: 'bot-detect', dead: false, rateLimited: false, challenge: false, message: 'HTTP 403 bot block' }
  }
  return { kind: 'none', dead: false, rateLimited: false, challenge: false }
}

/** A tiny HTML body dominated by script tags is a JS shell, not readable content. */
export function isJavaScriptShell(lowerHtml: string): boolean {
  const text = lowerHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (text.length > 180) return false
  const scripts = (lowerHtml.match(/<script\b/g) ?? []).length
  return scripts >= 1 && (lowerHtml.includes('id="root"') || lowerHtml.includes('id="app"') || lowerHtml.includes('__next') || lowerHtml.includes('window.'))
}

/** True when the status/body can be treated as readable evidence. */
export function isUsableResponse(statusCode: number, body: string, contentType = ''): boolean {
  if (statusCode < 200 || statusCode >= 300) return false
  const assessment = assessResponse(statusCode, body, contentType)
  return assessment.kind === 'none' && body.trim().length > 0
}

/** Classify a thrown fetch error as a dead/blocked target rather than a fatal pipeline error. */
export function assessFetchError(error: unknown): WallAssessment {
  const message = error instanceof Error ? error.message : String(error)
  if (/ENOTFOUND|NXDOMAIN|EAI_AGAIN|ECONNREFUSED|ECONNRESET|redirect loop|too many redirects/i.test(message)) {
    return { kind: 'dead', dead: true, rateLimited: false, challenge: false, message }
  }
  if (/429|rate.?limit/i.test(message)) {
    return { kind: 'rate-limit', dead: false, rateLimited: true, challenge: false, message }
  }
  if (/403|forbidden|blocked|captcha|challenge/i.test(message)) {
    return { kind: 'bot-detect', dead: false, rateLimited: false, challenge: false, message }
  }
  return { kind: 'none', dead: false, rateLimited: false, challenge: false, message }
}
