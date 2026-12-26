/** Per-instance editor: one card per backend endpoint, with inline connection test. */
import type { Translate } from './Field.tsx';
export interface InstanceValue {
    url: string;
    label: string;
    enabled: boolean;
}
export interface InstanceTestResult {
    ok: boolean;
    message?: string;
    latencyMs?: number;
}
export declare function InstanceEditor({ value, disabled, invalid, t, onTest, testingUrl, results, onChange }: {
    value: unknown;
    disabled?: boolean;
    invalid?: boolean | undefined;
    t: Translate;
    onTest?: ((instance: InstanceValue) => void) | undefined;
    testingUrl?: string | undefined;
    results?: Record<string, InstanceTestResult> | undefined;
    onChange: (value: InstanceValue[]) => void;
}): React.ReactElement;
//# sourceMappingURL=InstanceCard.d.ts.map