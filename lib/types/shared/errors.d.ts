/** Host-side error type carrying a machine-routable code through DSH's WebError. */
import { WebError } from '@deepseek-ai/dsh-web';
export declare class SearchToolsError extends WebError {
    readonly retryAfterMs: number | undefined;
    constructor(message: string, code: string, options?: {
        cause?: unknown;
        retryAfterMs?: number;
    });
}
/** Human-safe message for logs and the settings page. */
export declare function errorMessage(error: unknown): string;
/** Error code without leaking a stack or secret. */
export declare function errorCode(error: unknown, fallback: string): string;
//# sourceMappingURL=errors.d.ts.map