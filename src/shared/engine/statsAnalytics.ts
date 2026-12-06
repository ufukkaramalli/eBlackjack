import type {
  GameStats,
  RoundHistoryItem,
  StrategyMistakeCounts
} from '../types'

export type HistoryFilter = 'all' | 'win' | 'loss' | 'blackjack'
export type StrategyGrade = 'S' | 'A' | 'B' | 'C' | 'D'
export type MistakeCategoryKey = keyof StrategyMistakeCounts

export interface OutcomeDistribution {
  total: number
  blackjacks: number
  regularWins: number
  pushes: number
  losses: number
  bjPct: number
  winPct: number
  pushPct: number
  lossPct: number
}

/**
 * Computes return on investment percentage from net profit and total wagered.
 */
export function computeRoiPercent(netProfit: number, totalWagered: number): number | null {
  if (!Number.isFinite(totalWagered) || totalWagered <= 0) {
    return null
  }
  return Number(((netProfit / totalWagered) * 100).toFixed(1))
}

/**
 * Maps Basic Strategy decision accuracy to a letter grade once at least 3 decisions exist.
 */
export function computeStrategyGrade(
  accuracy: number | null,
  decisions: number
): StrategyGrade | null {
  if (accuracy === null || decisions < 3) {
    return null
  }
  if (accuracy >= 95) return 'S'
  if (accuracy >= 85) return 'A'
  if (accuracy >= 75) return 'B'
  if (accuracy >= 60) return 'C'
  return 'D'
}

/**
 * Finds the strategy category with the highest strictly positive mistake count.
 */
export function findWeakestMistakeCategory(
  mistakes: StrategyMistakeCounts
): MistakeCategoryKey | null {
  const entries: [MistakeCategoryKey, number][] = [
    ['hard', mistakes.hard],
    ['soft', mistakes.soft],
    ['pair', mistakes.pair],
    ['insurance', mistakes.insurance]
  ]

  let worstKey: MistakeCategoryKey | null = null
  let worstCount = 0

  for (const [key, count] of entries) {
    if (count > worstCount) {
      worstCount = count
      worstKey = key
    }
  }

  return worstKey
}

/**
 * Breaks settled hand outcomes into blackjack, non-blackjack wins, pushes, and losses.
 */
export function computeOutcomeDistribution(
  stats: Pick<GameStats, 'wins' | 'pushes' | 'losses' | 'blackjacks'>
): OutcomeDistribution {
  const blackjacks = Math.max(0, Math.min(stats.blackjacks, stats.wins))
  const regularWins = Math.max(0, stats.wins - blackjacks)
  const pushes = Math.max(0, stats.pushes)
  const losses = Math.max(0, stats.losses)
  const total = blackjacks + regularWins + pushes + losses

  if (total === 0) {
    return {
      total: 0,
      blackjacks: 0,
      regularWins: 0,
      pushes: 0,
      losses: 0,
      bjPct: 0,
      winPct: 0,
      pushPct: 0,
      lossPct: 0
    }
  }

  return {
    total,
    blackjacks,
    regularWins,
    pushes,
    losses,
    bjPct: Number(((blackjacks / total) * 100).toFixed(1)),
    winPct: Number(((regularWins / total) * 100).toFixed(1)),
    pushPct: Number(((pushes / total) * 100).toFixed(1)),
    lossPct: Number(((losses / total) * 100).toFixed(1))
  }
}

/**
 * Filters recent round history items by outcome category.
 */
export function filterHistoryItems(
  history: readonly RoundHistoryItem[],
  filter: HistoryFilter
): RoundHistoryItem[] {
  switch (filter) {
    case 'win':
      return history.filter(
        (item) =>
          item.net > 0 ||
          item.outcomes.some((o) => o === 'win' || o === 'blackjack')
      )
    case 'loss':
      return history.filter(
        (item) =>
          item.net < 0 ||
          item.outcomes.some((o) => o === 'lose' || o === 'bust')
      )
    case 'blackjack':
      return history.filter((item) => item.outcomes.includes('blackjack'))
    default:
      return [...history]
  }
}
