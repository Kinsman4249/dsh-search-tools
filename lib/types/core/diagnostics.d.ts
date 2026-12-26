/** Small in-memory diagnostic ring buffer; no secrets and no persistence. */
import type { DiagnosticEntry } from './types.ts';
export declare class Diagnostics {
    private readonly entries;
    record(error: unknown, fallbackCode: string, subject?: string): DiagnosticEntry;
    list(): DiagnosticEntry[];
    clear(): void;
}
//# sourceMappingURL=diagnostics.d.ts.map