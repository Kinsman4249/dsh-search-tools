/** Settings → Search Tools page. The only editable surface for this plugin. */
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client';
import type { LocalizedText } from '../core/types.ts';
import { type StoredConfig } from '../shared/defaults.ts';
import { type ConfigSection } from '../shared/diff.ts';
import { type CredentialInfo } from './credential-types.ts';
import { type Translate } from './components/Field.tsx';
export { FETCH_PROVIDER, SEARCH_PROVIDER } from './provider-ids.ts';
export interface WebSelection {
    searchProvider?: string;
    fetchProvider?: string;
}
/** The credential operations the page drives; values cross only on write. */
export interface CredentialsFace {
    describe(refs: string[]): Promise<{
        ok: boolean;
        value?: Record<string, CredentialInfo>;
    }>;
    set(ref: string, value: string): Promise<void>;
    unset(ref: string): Promise<void>;
}
/** The slice of `ctx.locale` the page consumes; kept structural for tests. */
export interface LocaleFace {
    resolveText(value: LocalizedText): string;
    getSnapshot(): {
        active: string;
    };
    subscribe(listener: () => void): () => void;
}
export interface SettingsPageProps {
    form: ConfigForm<StoredConfig>;
    web: ConfigForm<WebSelection>;
    credentials: CredentialsFace;
    t: Translate;
    locale: LocaleFace;
}
export declare function SettingsPage({ form, web, credentials, t, locale }: SettingsPageProps): React.ReactElement;
/** Keep the section type available to future tab implementations. */
export type { ConfigSection };
//# sourceMappingURL=SettingsPage.d.ts.map