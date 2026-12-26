/** Generic field renderer for adapter manifests. */
import type { AdapterField, JsonValue, LocalizedText } from '../../core/types.ts';
export type Translate = (key: string, params?: Record<string, unknown>) => string;
export interface FieldProps {
    field: AdapterField;
    value: unknown;
    disabled?: boolean | undefined;
    error?: string | undefined;
    secretConfigured?: boolean | undefined;
    secretWritable?: boolean | undefined;
    text: (value: LocalizedText) => string;
    t: Translate;
    onChange: (value: JsonValue) => void;
}
export declare function Field({ field, value, disabled, error, secretConfigured, secretWritable, text, t, onChange, }: FieldProps): import("react").JSX.Element | null;
//# sourceMappingURL=Field.d.ts.map