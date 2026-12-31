/** Conversation card for `web_research`; falls back to a compact row on bad meta. */

import { StateDot, Tag } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import type { ToolCallViewProps } from '@deepseek-ai/dsh-client-ui-tool/client'
import { useState } from 'react'
import { decideOffer } from './api.ts'

interface ResearchMeta {
  query?: string
  sourceCount?: number
  sources?: Array<{ url?: string; title?: string; domain?: string }>
  fetched?: Array<{ url?: string; title?: string; chars?: number; error?: string }>
  truncated?: boolean
  notes?: Array<{ kind?: string; message?: string }>
  gaps?: Array<{ url?: string; reason?: string }>
  offer?: { available?: boolean; reason?: string; stages?: string[] }
  offerId?: string
  challenge?: { vm?: string; url?: string; status?: string }
  stage?: string
}

type ResearchCardProps = ToolCallViewProps & PropsLocale<'dsh-search-tools'>

export function ResearchCard(props: ResearchCardProps): React.ReactElement {
  const { t } = props
  const block = props.block as unknown as { args?: unknown; meta?: unknown }
  const args = typeof block.args === 'object' && block.args !== null ? block.args as { query?: unknown } : {}
  const meta = normalizeMeta(block.meta)
  const query = meta?.query ?? (typeof args.query === 'string' ? args.query : 'web research')
  const phase = props.phase
  const [offerState, setOfferState] = useState<'idle' | 'working' | 'allowed' | 'kept' | 'failed'>('idle')
  const [offerMessage, setOfferMessage] = useState('')

  const decide = async (decision: 'allow' | 'keep-private') => {
    if (meta?.offerId === undefined || offerState === 'working') return
    setOfferState('working')
    setOfferMessage('')
    try {
      const sessionId = (props as unknown as { sessionId?: string }).sessionId
      if (sessionId === undefined) {
        setOfferState('failed')
        setOfferMessage(t('offerFailed'))
        return
      }
      const result = await decideOffer(sessionId, meta.offerId, decision)
      if (!result.ok) {
        setOfferState('failed')
        setOfferMessage(result.reason ?? t('offerFailed'))
        return
      }
      setOfferState(decision === 'allow' ? 'allowed' : 'kept')
    } catch {
      setOfferState('failed')
      setOfferMessage(t('offerFailed'))
    }
  }

  if (phase !== 'result' || meta === undefined) {
    return (
      <div className="dshst-research-head">
        <StateDot state="ongoing" />
        <span>{query}</span>
        <Tag tone="outline">{t('researchCardSearchFetch')}</Tag>
      </div>
    )
  }

  const fetched = meta.fetched ?? []
  const failed = fetched.filter(page => page.error !== undefined).length
  const fetchedOk = fetched.length - failed
  return (
    <div>
      <div className="dshst-research-head">
        <StateDot state={failed > 0 ? 'warning' : 'done'} />
        <strong>{query}</strong>
        <Tag tone="outline">{t('researchCardSources', { n: meta.sourceCount ?? meta.sources?.length ?? 0 })}</Tag>
        <Tag tone="outline">{failed > 0
          ? t('researchCardFetchedPartial', { ok: fetchedOk, n: fetched.length })
          : t('researchCardFetched', { n: fetched.length })}</Tag>
        {meta.truncated === true ? <Tag tone="warning">{t('researchCardTruncated')}</Tag> : null}
        <Tag tone="quiet">{t('researchCardUntrusted')}</Tag>
      </div>
      {meta.sources !== undefined && meta.sources.length > 0 ? (
        <ul className="dshst-research-list">
          {meta.sources.map((source, index) => (
            <li key={`${source.url ?? source.title ?? 'source'}-${index}`}>
              {source.url === undefined
                ? source.title ?? source.domain
                : <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title ?? source.domain ?? source.url}</a>}
            </li>
          ))}
        </ul>
      ) : null}
      {meta.fetched !== undefined && meta.fetched.length > 0 ? (
        <details className="dshst-details">
          <summary>{t('researchCardDetails')}</summary>
          <ul className="dshst-research-list">
            {meta.fetched.map((page, index) => (
              <li key={`${page.url ?? 'page'}-${index}`}>
                {page.title ?? page.url} · {page.chars ?? 0} {t('researchCardChars')}
                {page.error === undefined ? null : <span className="dshst-error"> · {page.error}</span>}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {meta.notes !== undefined && meta.notes.length > 0 ? (
        <details className="dshst-details">
          <summary>{t('researchCardNotes')}</summary>
          <ul className="dshst-research-list">
            {meta.notes.map((note, index) => <li key={`note-${index}`}>{note.message}</li>)}
          </ul>
        </details>
      ) : null}
      {meta.gaps !== undefined && meta.gaps.length > 0 ? (
        <details className="dshst-details">
          <summary>{t('researchCardGaps')}</summary>
          <ul className="dshst-research-list">
            {meta.gaps.map((gap, index) => <li key={`gap-${index}`}>{gap.url === undefined ? '' : `${gap.url}: `}{gap.reason}</li>)}
          </ul>
        </details>
      ) : null}
      {meta.offer?.available === true && meta.offerId !== undefined ? (
        <div className="dshst-offer" role="group" aria-label={t('offerTitle')}>
          <div className="dshst-offer-copy">
            <strong>{t('offerTitle')}</strong>
            <span>{meta.offer.reason ?? t('offerHint')}</span>
            {meta.offer.stages !== undefined ? <span>{meta.offer.stages.join(' · ')}</span> : null}
          </div>
          {offerState === 'allowed' ? <span className="dshst-offer-state">{t('offerAccepted')}</span>
            : offerState === 'kept' ? <span className="dshst-offer-state">{t('offerKept')}</span>
              : offerState === 'failed' ? <span className="dshst-offer-state dshst-error">{offerMessage || t('offerFailed')}</span>
                : (
                  <div className="dshst-offer-actions">
                    <button type="button" className="dshst-offer-button" disabled={offerState === 'working'} onClick={() => { void decide('allow') }}>
                      {offerState === 'working' ? t('offerWorking') : t('offerAllow')}
                    </button>
                    <button type="button" className="dshst-offer-button dshst-offer-quiet" disabled={offerState === 'working'} onClick={() => { void decide('keep-private') }}>
                      {t('offerKeepPrivate')}
                    </button>
                  </div>
                )}
        </div>
      ) : null}
      {meta.challenge !== undefined ? (
        <div className="dshst-offer">
          <div className="dshst-offer-copy">
            <strong>{t('challengeTitle')}</strong>
            <span>{t('challengeHint', { vm: meta.challenge.vm ?? '', status: meta.challenge.status ?? '' })}</span>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function httpUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? value : undefined
  } catch {
    return undefined
  }
}

function normalizeMeta(value: unknown): ResearchMeta | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const record = value as Record<string, unknown>
  const sources = Array.isArray(record.sources)
    ? record.sources.flatMap((entry) => {
      if (typeof entry !== 'object' || entry === null) return []
      const source = entry as Record<string, unknown>
      const url = httpUrl(source.url)
      const normalized = {
        ...(url === undefined ? {} : { url }),
        ...(typeof source.title === 'string' ? { title: source.title } : {}),
        ...(typeof source.domain === 'string' ? { domain: source.domain } : {}),
      }
      return Object.keys(normalized).length === 0 ? [] : [normalized]
    })
    : undefined
  const fetched = Array.isArray(record.fetched)
    ? record.fetched.flatMap((entry) => {
      if (typeof entry !== 'object' || entry === null) return []
      const page = entry as Record<string, unknown>
      const url = httpUrl(page.url)
      const normalized = {
        ...(url === undefined ? {} : { url }),
        ...(typeof page.title === 'string' ? { title: page.title } : {}),
        ...(typeof page.chars === 'number' ? { chars: page.chars } : {}),
        ...(typeof page.error === 'string' ? { error: page.error } : {}),
      }
      return Object.keys(normalized).length === 0 ? [] : [normalized]
    })
    : undefined
  return {
    ...(typeof record.query === 'string' ? { query: record.query } : {}),
    ...(typeof record.sourceCount === 'number' ? { sourceCount: record.sourceCount } : {}),
    ...(sources === undefined ? {} : { sources }),
    ...(fetched === undefined ? {} : { fetched }),
    ...(record.truncated === true ? { truncated: true } : {}),
    ...(Array.isArray(record.notes) ? {
      notes: record.notes.flatMap(entry => {
        if (typeof entry !== 'object' || entry === null) return []
        const note = entry as Record<string, unknown>
        return typeof note.message === 'string' ? [{ ...(typeof note.kind === 'string' ? { kind: note.kind } : {}), message: note.message }] : []
      }),
    } : {}),
    ...(Array.isArray(record.gaps) ? {
      gaps: record.gaps.flatMap(entry => {
        if (typeof entry !== 'object' || entry === null) return []
        const gap = entry as Record<string, unknown>
        return typeof gap.reason === 'string' ? [{ ...(typeof gap.url === 'string' ? { url: gap.url } : {}), reason: gap.reason }] : []
      }),
    } : {}),
    ...(typeof record.offer === 'object' && record.offer !== null && (record.offer as Record<string, unknown>).available === true ? {
      offer: {
        available: true,
        ...(typeof (record.offer as Record<string, unknown>).reason === 'string' ? { reason: (record.offer as Record<string, unknown>).reason as string } : {}),
        stages: Array.isArray((record.offer as Record<string, unknown>).stages) ? ((record.offer as Record<string, unknown>).stages as unknown[]).filter((v): v is string => typeof v === 'string') : [],
      },
    } : {}),
    ...(typeof record.offerId === 'string' ? { offerId: record.offerId } : {}),
    ...(typeof record.challenge === 'object' && record.challenge !== null ? {
      challenge: {
        ...(typeof (record.challenge as Record<string, unknown>).vm === 'string' ? { vm: (record.challenge as Record<string, unknown>).vm as string } : {}),
        ...(typeof (record.challenge as Record<string, unknown>).url === 'string' ? { url: (record.challenge as Record<string, unknown>).url as string } : {}),
        ...(typeof (record.challenge as Record<string, unknown>).status === 'string' ? { status: (record.challenge as Record<string, unknown>).status as string } : {}),
      },
    } : {}),
    ...(typeof record.stage === 'string' ? { stage: record.stage } : {}),
  }
}
