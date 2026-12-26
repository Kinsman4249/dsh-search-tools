/** Small, dependency-free validation helpers shared by adapters and the page. */
import type { AdapterIssue, AdapterManifest, AdapterValidation, JsonObject } from '../core/types.ts';
export declare function isRecord(value: unknown): value is Record<string, unknown>;
export declare function readString(value: unknown, fallback: string): string;
export declare function readBoolean(value: unknown, fallback: boolean): boolean;
export declare function readNumber(value: unknown, fallback: number): number;
export declare function readStringArray(value: unknown, fallback: string[]): string[];
export declare function normalizeTags(values: readonly string[]): string[];
export declare function issue(path: string, message: string, code?: string, params?: Record<string, string | number>): AdapterIssue;
export declare function result(issues: readonly AdapterIssue[]): AdapterValidation;
/** Validate fields declared by an external adapter manifest without adapter code in the browser. */
export declare function validateManifestConfig(manifest: AdapterManifest, config: unknown): AdapterValidation;
/** Return a plain JSON object from an unknown adapter config. */
export declare function asJsonObject(value: unknown): JsonObject;
/** Build a stable cache key from JSON-shaped values. */
export declare function stableKey(value: unknown): string;
//# sourceMappingURL=validation.d.ts.map