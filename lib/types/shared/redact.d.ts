/** Redact URLs and secret-looking values from user-visible diagnostics. */
/**
 * Keep diagnostics useful without copying a full query, URL credentials, or
 * bearer token into the UI. This is deliberately text-level: errors from
 * native fetch/native workers have no structured field to sanitize.
 */
export declare function redactText(value: string, maxChars?: number): string;
//# sourceMappingURL=redact.d.ts.map