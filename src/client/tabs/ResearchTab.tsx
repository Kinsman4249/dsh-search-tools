/** Research tab: scope, character budget, execution, and model-facing prompt. */

import { IconBrowseOutlineRegular, IconGaugeOutlineRegular, IconSparkleRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import type { SettingsModel } from '../settings-model.ts'
import { ResearchBudget } from '../components/ResearchBudget.tsx'
import { ResearchPrompt } from '../components/ResearchPrompt.tsx'
import { SectionCard } from '../components/SectionCard.tsx'
import { BooleanRow, NumberRow } from '../components/SettingRows.tsx'

export function ResearchTab({ model }: { model: SettingsModel }): React.ReactElement {
  const { t, draft, readOnly, edit } = model
  const research = draft.research
  return (
    <div className="dshst-stack">
      <SectionCard icon={<IconSparkleRegular size={16} />} title={t('researchScope')} description={t('researchHint')}>
        <div className="dshst-group-body">
          <BooleanRow
            t={t}
            label={t('researchEnabled')}
            hint={t('researchEnabledHint')}
            checked={research.enabled}
            disabled={readOnly}
            onChange={(value) => edit({ ...draft, research: { ...research, enabled: value } })}
          />
          <NumberRow label={t('researchMaxResults')} value={research.maxResults} min={1} max={20} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, maxResults: value } })} />
          <NumberRow label={t('researchMaxFetch')} value={research.maxFetch} min={1} max={10} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, maxFetch: value } })} />
          <NumberRow label={t('researchDefaultFetchTop')} value={research.defaultFetchTop} min={0} max={10} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, defaultFetchTop: value } })} />
        </div>
      </SectionCard>
      <SectionCard icon={<IconBrowseOutlineRegular size={16} />} title={t('contentBudget')} description={t('contentBudgetHint')}>
        <div className="dshst-group-body">
          <NumberRow label={t('researchMaxCharsPerPage')} value={research.maxCharsPerPage} min={1000} max={200000} step={1000} unit={t('chars')} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, maxCharsPerPage: value } })} />
          <NumberRow label={t('researchMaxTotalChars')} value={research.maxTotalChars} min={1000} max={500000} step={1000} unit={t('chars')} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, maxTotalChars: value } })} />
          <div className="dshst-span2"><ResearchBudget research={research} t={t} /></div>
        </div>
      </SectionCard>
      <SectionCard icon={<IconGaugeOutlineRegular size={16} />} title={t('execution')} description={t('executionHint')}>
        <div className="dshst-group-body">
          <NumberRow label={t('researchConcurrency')} value={research.concurrency} min={1} max={8} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, concurrency: value } })} />
          <NumberRow label={t('researchTimeout')} value={research.timeoutMs} min={5000} max={600000} step={1000} unit="ms" disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, timeoutMs: value } })} />
        </div>
      </SectionCard>
      <SectionCard icon={<IconGaugeOutlineRegular size={16} />} title={t('researchPrivacyTitle')} description={t('researchPrivacyHint')}>
        <div className="dshst-group-body">
          <BooleanRow t={t} label={t('researchOfferFanout')} hint={t('researchOfferFanoutHint')} checked={research.offerFanout} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, offerFanout: value } })} />
          <BooleanRow t={t} label={t('researchStage3Approval')} hint={t('researchStage3ApprovalHint')} checked={research.requireStage3Approval} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, requireStage3Approval: value } })} />
          <BooleanRow t={t} label={t('researchWayback')} hint={t('researchWaybackHint')} checked={research.wayback} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, wayback: value } })} />
          <BooleanRow t={t} label={t('researchLateral')} hint={t('researchLateralHint')} checked={research.lateral} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, lateral: value } })} />
          <BooleanRow t={t} label={t('researchHound')} hint={t('researchHoundHint')} checked={research.hound} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, hound: value } })} />
          <BooleanRow t={t} label={t('researchBrowser')} hint={t('researchBrowserHint')} checked={research.browser} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, browser: value } })} />
          <BooleanRow t={t} label={t('researchBrowserVpn')} hint={t('researchBrowserVpnHint')} checked={research.browserVpnCheck} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, browserVpnCheck: value } })} />
          <NumberRow label={t('researchMinSources')} value={research.minUsableSources} min={0} max={20} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, minUsableSources: value } })} />
          <NumberRow label={t('researchMinPages')} value={research.minFetchedPages} min={0} max={10} disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, minFetchedPages: value } })} />
          <NumberRow label={t('researchStage1Timeout')} value={research.stage1TimeoutMs} min={1000} max={120000} step={1000} unit="ms" disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, stage1TimeoutMs: value } })} />
          <NumberRow label={t('researchStage2Timeout')} value={research.stage2TimeoutMs} min={1000} max={300000} step={1000} unit="ms" disabled={readOnly} onChange={(value) => edit({ ...draft, research: { ...research, stage2TimeoutMs: value } })} />
        </div>
      </SectionCard>
      <ResearchPrompt research={research} t={t} />
    </div>
  )
}
