/** Non-adapter setting rows used by the Research tab. */
import type { Translate } from './Field.tsx';
export declare function BooleanRow({ t, label, hint, checked, disabled, onChange }: {
    t: Translate;
    label: string;
    hint?: string | undefined;
    checked: boolean;
    disabled: boolean;
    onChange: (value: boolean) => void;
}): React.ReactElement;
export declare function NumberRow({ label, value, min, max, step, unit, hint, disabled, onChange }: {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number | undefined;
    unit?: string | undefined;
    hint?: string | undefined;
    disabled: boolean;
    onChange: (value: number) => void;
}): React.ReactElement;
//# sourceMappingURL=SettingRows.d.ts.map