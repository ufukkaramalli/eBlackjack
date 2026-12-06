import { describe, expect, it } from 'vitest'
import { DEFAULT_STATS, type GameStats } from '../types'
import {
  BADGE_DEFINITIONS,
  evaluateBadgeUnlocks,
  getBadgeProgress
} from './challenges'

function makeStats(overrides: Partial<GameStats> = {}): GameStats {
  return {
    ...DEFAULT_STATS,
    unlockedLounges: [...DEFAULT_STATS.unlockedLounges],
    unlockedBadges: [...DEFAULT_STATS.unlockedBadges],
    history: [],
    strategy: {
      ...DEFAULT_STATS.strategy,
      mistakesByCategory: { ...DEFAULT_STATS.strategy.mistakesByCategory }
    },
    ...overrides
  }
}

describe('Badges & challenges evaluation engine', () => {
  it('unlocks badges when conditions are met and never revokes prior unlocks', () => {
    const initial = makeStats({ blackjacks: 1, bestStreak: 3 })
    const first = evaluateBadgeUnlocks(initial, 1000)
    expect(first.newlyUnlocked).toEqual(['first-blackjack', 'hot-streak-3'])
    expect(first.unlockedBadges).toEqual(['first-blackjack', 'hot-streak-3'])

    // Re-evaluating with identical stats reports 0 newlyUnlocked
    const repeat = evaluateBadgeUnlocks(
      makeStats({ ...initial, unlockedBadges: first.unlockedBadges }),
      1000
    )
    expect(repeat.newlyUnlocked).toEqual([])
    expect(repeat.unlockedBadges).toEqual(['first-blackjack', 'hot-streak-3'])

    // Pre-existing badges persist even if counters are hypothetical lower values
    const sticky = evaluateBadgeUnlocks(
      makeStats({ unlockedBadges: ['vip-privet-unlock'] }),
      500
    )
    expect(sticky.unlockedBadges).toContain('vip-privet-unlock')
  })

  it('tracks side-bet multiplier, strategy streak, and lounge unlock badges cleanly', () => {
    const stats = makeStats({
      sideBetWins: 2,
      biggestSideBetMultiplier: 25,
      strategy: {
        ...DEFAULT_STATS.strategy,
        bestStreak: 10
      }
    })
    const res = evaluateBadgeUnlocks(stats, 7500)
    expect(res.unlockedBadges).toEqual([
      'side-bet-hit',
      'side-bet-big',
      'strategy-master-10',
      'high-roller-unlock',
      'vip-privet-unlock'
    ])

    const streakDef = BADGE_DEFINITIONS.find((b) => b.id === 'hot-streak-5')!
    expect(getBadgeProgress(streakDef, makeStats({ bestStreak: 3 }), 1000)).toEqual({
      current: 3,
      target: 5,
      percent: 60
    })
  })
})
