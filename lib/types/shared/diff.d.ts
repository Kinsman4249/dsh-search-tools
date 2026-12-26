/** Section-level diffing for the settings page's save path. Browser-safe. */
import type { JsonValue } from '../core/types.ts';
import type { StoredConfig } from './defaults.ts';
export type ConfigSection = keyof StoredConfig;
export type PathOp = {
    op: 'set';
    path: string[];
    value: JsonValue;
} | {
    op: 'unset';
    path: string[];
};
export declare function deepEqual(left: unknown, right: unknown): boolean;
/** Merge known current values under a draft, preserving keys this page version does not know. */
export declare function mergeUnknown(current: unknown, draft: unknown): JsonValue;
/**
 * Produce one atomic batch: a section equal to its inherited base is unset, a
 * changed section is set with unknown keys preserved.
 */
export declare function diffSections(draft: StoredConfig, current: StoredConfig, base: StoredConfig, sections?: readonly ConfigSection[]): PathOp[];
/** Normalise an unknown config value to the sections the page edits. */
export declare function asStoredConfig(value: unknown): Partial<StoredConfig>;
//# sourceMappingURL=diff.d.ts.map