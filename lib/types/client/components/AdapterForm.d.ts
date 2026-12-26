/** Manifest-driven fields, optional groups, collapsed advanced settings, and write-only secrets. */
import type { AdapterField, AdapterIssue, AdapterManifest, JsonObject, LocalizedText } from '../../core/types.ts';
import type { CredentialInfo } from '../credential-types.ts';
import { type Translate } from './Field.tsx';
import { type InstanceTestResult, type InstanceValue } from './InstanceCard.tsx';
type SecretRef = NonNullable<AdapterManifest['secretRefs']>[number];
export interface ResolvedAdapterGroup {
    id: string;
    label: string;
    description?: string | undefined;
    advanced: boolean;
    fields: AdapterField[];
    secrets: SecretRef[];
}
/**
 * Resolve manifest groups without requiring every adapter to declare them.
 * Unknown group ids fall back to the first group; advanced fields without a
 * declared advanced group get a generated disclosure.
 */
export declare function resolveAdapterGroups(manifest: AdapterManifest, text: (value: LocalizedText) => string, t: Translate): ResolvedAdapterGroup[];
export declare function AdapterForm({ manifest, config, errors, disabled, text, t, groupIds, onTestInstance, testingInstanceUrl, instanceResults, secretInfo, secretDrafts, secretBusy, secretErrors, onSecretDraft, onSecretSave, onSecretClear, onChange, }: {
    manifest: AdapterManifest;
    config: JsonObject;
    errors: readonly AdapterIssue[];
    disabled: boolean;
    text: (value: LocalizedText) => string;
    t: Translate;
    groupIds?: readonly string[] | undefined;
    onTestInstance?: ((instance: InstanceValue) => void) | undefined;
    testingInstanceUrl?: string | undefined;
    instanceResults?: Record<string, InstanceTestResult> | undefined;
    secretInfo: Record<string, CredentialInfo>;
    secretDrafts: Record<string, string>;
    secretBusy: string | undefined;
    secretErrors?: Record<string, string> | undefined;
    onSecretDraft: (ref: string, value: string) => void;
    onSecretSave: (ref: string) => void;
    onSecretClear: (ref: string) => void;
    onChange: (config: JsonObject) => void;
}): React.ReactElement;
export {};
//# sourceMappingURL=AdapterForm.d.ts.map