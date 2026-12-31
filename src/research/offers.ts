/** In-memory, session-scoped fan-out offers with one-time consent. */

import { randomUUID } from 'node:crypto'
import type { ResearchArgs } from './types.ts'

export type OfferStatus = 'pending' | 'approved' | 'refused' | 'running' | 'done'
export type OfferDecision = 'allow' | 'keep-private'

export interface OfferRecord {
  id: string
  sessionId: string
  query: string
  args: ResearchArgs
  createdAt: number
  expiresAt: number
  status: OfferStatus
  stage3Approved: boolean
}

export interface OfferDecisionResult {
  ok: boolean
  reason?: string
  offer?: OfferRecord
}

const OFFER_TTL_MS = 30 * 60_000

export class OfferStore {
  private readonly offers = new Map<string, OfferRecord>()

  constructor(private readonly now: () => number = Date.now) {}

  create(sessionId: string, args: ResearchArgs, stage3Approved: boolean): OfferRecord {
    const now = this.now()
    const record: OfferRecord = {
      id: randomUUID(),
      sessionId,
      query: args.query.trim(),
      args: { ...args, ...(args.queries === undefined ? {} : { queries: [...args.queries] }) },
      createdAt: now,
      expiresAt: now + OFFER_TTL_MS,
      status: 'pending',
      stage3Approved,
    }
    this.offers.set(record.id, record)
    this.prune(now)
    return record
  }

  get(id: string): OfferRecord | undefined {
    return this.offers.get(id)
  }

  /** User-only decision. An unanswered or expired offer is never treated as consent. */
  decide(id: string, sessionId: string, decision: OfferDecision): OfferDecisionResult {
    const offer = this.offers.get(id)
    if (offer === undefined) return { ok: false, reason: 'This offer no longer exists.' }
    if (offer.sessionId !== sessionId) return { ok: false, reason: 'This offer belongs to another session.' }
    if (offer.status !== 'pending') return { ok: false, reason: 'This offer was already answered.' }
    if (offer.expiresAt <= this.now()) {
      offer.status = 'refused'
      return { ok: false, reason: 'This offer expired.' }
    }
    offer.status = decision === 'allow' ? 'approved' : 'refused'
    return { ok: true, offer }
  }

  /** Atomically move an approved offer into its one background run. */
  claim(id: string, sessionId: string): OfferDecisionResult {
    const offer = this.offers.get(id)
    if (offer === undefined) return { ok: false, reason: 'This offer no longer exists.' }
    if (offer.sessionId !== sessionId) return { ok: false, reason: 'This offer belongs to another session.' }
    if (offer.status !== 'approved') return { ok: false, reason: offer.status === 'running' ? 'This offer is already running.' : 'This offer was not approved.' }
    if (offer.expiresAt <= this.now()) return { ok: false, reason: 'This offer expired.' }
    offer.status = 'running'
    return { ok: true, offer }
  }

  finish(id: string): void {
    const offer = this.offers.get(id)
    if (offer !== undefined) offer.status = 'done'
  }

  private prune(now: number): void {
    for (const offer of this.offers.values()) {
      if (offer.expiresAt <= now && offer.status === 'pending') offer.status = 'refused'
    }
  }
}
