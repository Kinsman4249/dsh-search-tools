/** Classify dead links, rate limits, and bot walls from a fetch response body. */
export type WallKind = 'none' | 'dead' | 'rate-limit' | 'cloudflare-iuam' | 'turnstile' | 'cloudflare-waf' | 'recaptcha-v2' | 'recaptcha-v3' | 'hcaptcha' | 'js-shell' | 'bot-detect';
export interface WallAssessment {
    kind: WallKind;
    dead: boolean;
    rateLimited: boolean;
    challenge: boolean;
    message?: string;
}
/** Assess one HTTP response. Content markers are checked only when the body is non-empty. */
export declare function assessResponse(statusCode: number, body: string, contentType?: string): WallAssessment;
/** A tiny HTML body dominated by script tags is a JS shell, not readable content. */
export declare function isJavaScriptShell(lowerHtml: string): boolean;
/** True when the status/body can be treated as readable evidence. */
export declare function isUsableResponse(statusCode: number, body: string, contentType?: string): boolean;
/** Classify a thrown fetch error as a dead/blocked target rather than a fatal pipeline error. */
export declare function assessFetchError(error: unknown): WallAssessment;
//# sourceMappingURL=walls.d.ts.map