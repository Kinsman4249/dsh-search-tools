/** Radio-card adapter picker with per-adapter configured state. */
import type { AdapterManifest, JsonObject, LocalizedText } from '../../core/types.ts';
import type { Translate } from './Field.tsx';
export declare function AdapterPicker({ manifests, value, configs, refreshing, disabled, text, t, onRefresh, onChange }: {
    manifests: readonly AdapterManifest[];
    value: string;
    configs: Record<string, JsonObject>;
    refreshing: boolean;
    disabled?: boolean;
    text: (value: LocalizedText) => string;
    t: Translate;
    onRefresh: () => void;
    onChange: (id: string) => void;
}): React.ReactElement;
//# sourceMappingURL=AdapterPicker.d.ts.map