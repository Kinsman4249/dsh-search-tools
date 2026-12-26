/** Bundle-page warning shown while this plugin owns a built-in provider. */
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client';
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import type { StoredConfig } from '../shared/defaults.ts';
import { type WebSelection } from './SettingsPage.tsx';
type TakeoverWarningProps = PropsRuntime<'plugins.detail.section'> & PropsLocale<'dsh-search-tools'> & {
    form: ConfigForm<StoredConfig>;
    web: ConfigForm<WebSelection>;
};
export declare function TakeoverWarning({ subject, form, web, t }: TakeoverWarningProps): React.ReactElement | null;
export {};
//# sourceMappingURL=TakeoverWarning.d.ts.map