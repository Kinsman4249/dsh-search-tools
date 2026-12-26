/** Dot-path helpers used by adapter manifests and the generic settings form. */
import type { JsonObject, JsonValue } from '../core/types.ts';
export declare function pathOf(key: string): string[];
export declare function getPath(value: unknown, key: string): unknown;
/** Return a copy with one dot-path set; intermediate plain objects are created. */
export declare function setPath(source: JsonObject, key: string, next: JsonValue): JsonObject;
//# sourceMappingURL=path.d.ts.map