/** Fixed public HTML endpoints, descriptors, and safe URL construction for local-direct. */
import type { LocalDirectConfig, LocalDirectEngine, LocalDirectProfile } from './schema.ts';
import { type LocalDirectParseOptions, type LocalDirectParseResult } from './parse.ts';
export interface LocalDirectEngineDescriptor {
    readonly id: LocalDirectEngine;
    readonly origin: string;
    readonly path: string;
    readonly label: string;
    /**
     * Brave Search answers the Chrome Impit profile with a stable 429 while the
     * same request succeeds with the Firefox profile. Pin only that engine's
     * transport profile; the user-facing `profile` remains authoritative for
     * engines that do not declare an override.
     */
    readonly transportProfile?: LocalDirectProfile;
    buildUrl(query: string, config: LocalDirectConfig): URL;
    parse(html: string, options?: LocalDirectParseOptions): LocalDirectParseResult;
    noResults(html: string): boolean;
}
/**
 * The single engine registry. Adding an engine requires one schema union
 * member and one descriptor entry; TypeScript rejects an incomplete record.
 */
export declare const LOCAL_DIRECT_ENGINE_DESCRIPTORS: Readonly<Record<LocalDirectEngine, LocalDirectEngineDescriptor>>;
export declare const LOCAL_DIRECT_ORIGINS: Readonly<Record<LocalDirectEngine, string>>;
export declare const LOCAL_DIRECT_ENGINE_LABELS: Readonly<Record<LocalDirectEngine, string>>;
/** Query parameter names are part of the fixed contract; only values vary. */
export declare function buildEngineUrl(engine: LocalDirectEngine, query: string, config: LocalDirectConfig): URL;
export declare function acceptLanguageFor(config: LocalDirectConfig): string | undefined;
export declare function assertFixedOrigin(engine: LocalDirectEngine, url: string): void;
//# sourceMappingURL=engines.d.ts.map