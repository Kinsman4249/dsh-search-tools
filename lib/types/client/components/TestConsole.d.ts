/** Inline search/fetch test controls and the structured result reader. */
import type { PreviewState } from '../preview-types.ts';
import type { Translate } from './Field.tsx';
export declare function TestConsole({ t, kind, value, placeholder, label, testing, disabled, onChange, onTest }: {
    t: Translate;
    kind: 'search' | 'fetch';
    value: string;
    placeholder: string;
    label: string;
    testing: boolean;
    disabled: boolean;
    onChange: (value: string) => void;
    onTest: () => void;
}): React.ReactElement;
export declare function TestResult({ preview, t }: {
    preview: PreviewState | undefined;
    t: Translate;
}): React.ReactElement | null;
//# sourceMappingURL=TestConsole.d.ts.map