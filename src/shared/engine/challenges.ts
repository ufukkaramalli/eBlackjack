import type { TranslationKey } from '../i18n'
import type { BadgeId, GameStats } from '../types'
import { computeUnlockedLounges } from './lounges'

export interface BadgeDefinition {
  id: BadgeId
  icon: string
  titleKey: TranslationKey
  descKey: TranslationKey
  target: number
  getValue: (stats: GameStats, bankroll: number) => number
}

export const BADGE_DEFINITIONS: readonly BadgeDefinition[] = [
  {
    id: 'first-blackjack',
    icon: '♠',
    titleKey: 'badge.first-blackjack.title',
    descKey: 'badge.first-blackjack.desc',
    target: 1,
    getValue: (stats) => Math.min(1, stats.blackjacks)
  },
  {
    id: 'hot-streak-3',
    icon: '🔥',
    titleKey: 'badge.hot-streak-3.title',
    descKey: 'badge.hot-streak-3.desc',
    target: 3,
    getValue: (stats) => Math.min(3, stats.bestStreak)
  },
  {
    id: 'hot-streak-5',
    icon: '⚡',
    titleKey: 'badge.hot-streak-5.title',
    descKey: 'badge.hot-streak-5.desc',
    target: 5,
    getValue: (stats) => Math.min(5, stats.bestStreak)
  },
  {
    id: 'side-bet-hit',
    icon: '✦',
    titleKey: 'badge.side-bet-hit.title',
    descKey: 'badge.side-bet-hit.desc',
    target: 1,
    getValue: (stats) => Math.min(1, stats.sideBetWins)
  },
  {
    id: 'side-bet-big',
    icon: '💎',
    titleKey: 'badge.side-bet-big.title',
    descKey: 'badge.side-bet-big.desc',
    target: 25,
    getValue: (stats) => Math.min(25, stats.biggestSideBetMultiplier)
  },
  {
    id: 'strategy-master-10',
    icon: '♛',
    titleKey: 'badge.strategy-master-10.title',
    descKey: 'badge.strategy-master-10.desc',
    target: 10,
    getValue: (stats) => Math.min(10, stats.strategy.bestStreak)
  },
  {
    id: 'high-roller-unlock',
    icon: '★',
    titleKey: 'badge.high-roller-unlock.title',
    descKey: 'badge.high-roller-unlock.desc',
    target: 1,
    getValue: (stats, bankroll) =>
      computeUnlockedLounges(bankroll, stats).includes('high-roller') ? 1 : 0
  },
  {
    id: 'vip-privet-unlock',
    icon: '👑',
    titleKey: 'badge.vip-privet-unlock.title',
    descKey: 'badge.vip-privet-unlock.desc',
    target: 1,
    getValue: (stats, bankroll) =>
      computeUnlockedLounges(bankroll, stats).includes('vip-privet') ? 1 : 0
  }
] as const

export function getBadgeProgress(
  def: BadgeDefinition,
  stats: GameStats,
  bankroll: number
): { current: number; target: number; percent: number } {
  const current = Math.min(def.target, Math.max(0, def.getValue(stats, bankroll)))
  const percent = def.target > 0 ? Math.round((current / def.target) * 100) : 100
  return { current, target: def.target, percent }
}

export function evaluateBadgeUnlocks(
  stats: GameStats,
  bankroll: number
): { unlockedBadges: BadgeId[]; newlyUnlocked: BadgeId[] } {
  const already = new Set<BadgeId>(
    Array.isArray(stats.unlockedBadges) ? stats.unlockedBadges : []
  )
  const newlyUnlocked: BadgeId[] = []

  for (const def of BADGE_DEFINITIONS) {
    if (already.has(def.id)) continue
    if (def.getValue(stats, bankroll) >= def.target) {
      already.add(def.id)
      newlyUnlocked.push(def.id)
    }
  }

  return {
    unlockedBadges: BADGE_DEFINITIONS.map((b) => b.id).filter((id) => already.has(id)),
    newlyUnlocked
  }
}
