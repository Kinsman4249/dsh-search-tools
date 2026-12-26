/** Client half: Settings → Search Tools and the `web_research` tool card. */
import type { Context as ClientContext } from '@deepseek-ai/cordis';
import { zh } from './locales.ts';
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        'dsh-search-tools': keyof typeof zh;
    }
}
/** Cordis plugin name for the browser half. */
export declare const name = "dsh-search-tools";
/** Services this browser half consumes. */
export declare const inject: string[];
export declare function apply(ctx: ClientContext): void;
//# sourceMappingURL=index.d.ts.map