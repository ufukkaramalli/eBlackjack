import type { TranslationKey } from '../i18n'
import type { GameStats, LoungeId, TableTheme } from '../types'

export interface LoungeDefinition {
  id: LoungeId
  nameKey: TranslationKey
  taglineKey: TranslationKey
  minBet: number
  maxBet: number
  maxSideBet: number
  unlockBankroll: number
  unlockHands: number
  recommendedTheme: TableTheme
  defaultDeckCount: 1 | 4 | 6 | 8
  defaultDealerHitsSoft17: boolean
  coachAllowed: boolean
  chips: readonly number[]
}

export const LOUNGE_ORDER: readonly LoungeId[] = [
  'lounge',
  'monte-carlo',
  'high-roller',
  'vip-privet'
] as const

export const LOUNGES: Record<LoungeId, LoungeDefinition> = {
  lounge: {
    id: 'lounge',
    nameKey: 'lounge.lounge.name',
    taglineKey: 'lounge.lounge.tagline',
    minBet: 5,
    maxBet: 500,
    maxSideBet: 100,
    unlockBankroll: 0,
    unlockHands: 0,
    recommendedTheme: 'emerald',
    defaultDeckCount: 6,
    defaultDealerHitsSoft17: true,
    coachAllowed: true,
    chips: [5, 25, 50, 100]
  },
  'monte-carlo': {
    id: 'monte-carlo',
    nameKey: 'lounge.monte-carlo.name',
    taglineKey: 'lounge.monte-carlo.tagline',
    minBet: 25,
    maxBet: 1500,
    maxSideBet: 250,
    unlockBankroll: 1500,
    unlockHands: 6,
    recommendedTheme: 'midnight',
    defaultDeckCount: 6,
    defaultDealerHitsSoft17: false,
    coachAllowed: false,
    chips: [25, 50, 100, 500]
  },
  'high-roller': {
    id: 'high-roller',
    nameKey: 'lounge.high-roller.name',
    taglineKey: 'lounge.high-roller.tagline',
    minBet: 100,
    maxBet: 5000,
    maxSideBet: 500,
    unlockBankroll: 3500,
    unlockHands: 15,
    recommendedTheme: 'burgundy',
    defaultDeckCount: 8,
    defaultDealerHitsSoft17: false,
    coachAllowed: false,
    chips: [100, 250, 500, 1000]
  },
  'vip-privet': {
    id: 'vip-privet',
    nameKey: 'lounge.vip-privet.name',
    taglineKey: 'lounge.vip-privet.tagline',
    minBet: 250,
    maxBet: 25000,
    maxSideBet: 2000,
    unlockBankroll: 7500,
    unlockHands: 30,
    recommendedTheme: 'obsidian',
    defaultDeckCount: 4,
    defaultDealerHitsSoft17: false,
    coachAllowed: false,
    chips: [250, 500, 1000, 2500]
  }
}

export function isLoungeId(value: unknown): value is LoungeId {
  return typeof value === 'string' && LOUNGE_ORDER.includes(value as LoungeId)
}

export function getLoungeDefinition(id: LoungeId): LoungeDefinition {
  return LOUNGES[id] ?? LOUNGES.lounge
}

export function computeUnlockedLounges(currentBankroll: number, stats: GameStats): LoungeId[] {
  const existing = new Set<LoungeId>(
    Array.isArray(stats.unlockedLounges) ? stats.unlockedLounges.filter(isLoungeId) : []
  )
  existing.add('lounge')

  const bestBankroll = Math.max(currentBankroll, stats.peakBankroll ?? 0)

  for (const id of LOUNGE_ORDER) {
    const def = LOUNGES[id]
    if (bestBankroll >= def.unlockBankroll || stats.handsPlayed >= def.unlockHands) {
      existing.add(id)
    }
  }

  return LOUNGE_ORDER.filter((id) => existing.has(id))
}

export function getLoungeUnlockProgress(
  id: LoungeId,
  currentBankroll: number,
  stats: GameStats
): number {
  const def = getLoungeDefinition(id)
  if (def.unlockBankroll === 0 && def.unlockHands === 0) return 100
  const unlocked = computeUnlockedLounges(currentBankroll, stats)
  if (unlocked.includes(id)) return 100

  const bestBankroll = Math.max(currentBankroll, stats.peakBankroll ?? 0)
  const bankrollPct = def.unlockBankroll > 0 ? bestBankroll / def.unlockBankroll : 0
  const handsPct = def.unlockHands > 0 ? stats.handsPlayed / def.unlockHands : 0
  return Math.min(99, Math.max(0, Math.round(Math.max(bankrollPct, handsPct) * 100)))
}
