import { t, type Locale } from '../i18n'
import type { Card, Rank } from '../types'

export type CountAdvantage = 'player' | 'house' | 'neutral'

export interface HiLoSnapshot {
  runningCount: number
  trueCount: number
  remainingDecks: number
  advantage: CountAdvantage
  betMultiplierHint: string
}

export function getHiLoCardValue(rank: Rank): -1 | 0 | 1 {
  if (rank === '2' || rank === '3' || rank === '4' || rank === '5' || rank === '6') {
    return 1
  }
  if (rank === '7' || rank === '8' || rank === '9') {
    return 0
  }
  return -1
}

function normalizeZero(value: number): number {
  return Object.is(value, -0) || value === 0 ? 0 : value
}

export function computeHiLoSnapshot(
  runningCount: number,
  remainingCards: number,
  locale: Locale = 'tr'
): HiLoSnapshot {
  const safeRemainingCards = Math.max(0, remainingCards)
  const rawDecks = Math.max(0.5, safeRemainingCards / 52)
  const remainingDecks = Math.round(rawDecks * 10) / 10
  const trueCount = normalizeZero(Math.round((runningCount / rawDecks) * 10) / 10)
  const normalizedRunning = normalizeZero(runningCount)

  let advantage: CountAdvantage = 'neutral'
  let betMultiplierHint = t(locale, 'counting.betHint.standard')

  if (trueCount >= 2) {
    advantage = 'player'
    betMultiplierHint =
      trueCount >= 4 ? t(locale, 'counting.betHint.high') : t(locale, 'counting.betHint.medium')
  } else if (trueCount <= -1) {
    advantage = 'house'
    betMultiplierHint = t(locale, 'counting.betHint.min')
  }

  return {
    runningCount: normalizedRunning,
    trueCount,
    remainingDecks,
    advantage,
    betMultiplierHint
  }
}

export function updateRunningCountFromVisibleCards(
  currentCount: number,
  countedIds: Set<string>,
  cards: Card[]
): { runningCount: number; newlyCounted: number } {
  let runningCount = currentCount
  let newlyCounted = 0

  for (const card of cards) {
    if (!card.faceUp || countedIds.has(card.id)) continue
    countedIds.add(card.id)
    runningCount += getHiLoCardValue(card.rank)
    newlyCounted += 1
  }

  return {
    runningCount: normalizeZero(runningCount),
    newlyCounted
  }
}
