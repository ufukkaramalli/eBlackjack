import { describe, expect, it } from 'vitest'
import { DEFAULT_STATS, type GameStats } from '../types'
import {
  LOUNGES,
  LOUNGE_ORDER,
  computeUnlockedLounges,
  getLoungeDefinition,
  getLoungeUnlockProgress,
  isLoungeId
} from './lounges'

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

describe('VIP lounges progression engine', () => {
  it('defines four ascending lounges with unique chip denominations and limits', () => {
    expect(LOUNGE_ORDER).toEqual(['lounge', 'monte-carlo', 'high-roller', 'vip-privet'])
    for (let i = 1; i < LOUNGE_ORDER.length; i++) {
      const prev = getLoungeDefinition(LOUNGE_ORDER[i - 1])
      const curr = getLoungeDefinition(LOUNGE_ORDER[i])
      expect(curr.minBet).toBeGreaterThan(prev.minBet)
      expect(curr.maxBet).toBeGreaterThan(prev.maxBet)
      expect(curr.chips).toHaveLength(4)
    }
    expect(LOUNGES['vip-privet'].recommendedTheme).toBe('obsidian')
    expect(LOUNGES.lounge.defaultDealerHitsSoft17).toBe(true)
    expect(LOUNGES['monte-carlo'].defaultDealerHitsSoft17).toBe(false)
    expect(LOUNGES['high-roller'].defaultDealerHitsSoft17).toBe(false)
    expect(LOUNGES['vip-privet'].defaultDealerHitsSoft17).toBe(false)
    expect(LOUNGES.lounge.coachAllowed).toBe(true)
    expect(LOUNGES['monte-carlo'].coachAllowed).toBe(false)
    expect(LOUNGES['high-roller'].coachAllowed).toBe(false)
    expect(LOUNGES['vip-privet'].coachAllowed).toBe(false)
  })

  it('validates lounge IDs and keeps unlocked lounges permanent', () => {
    expect(isLoungeId('lounge')).toBe(true)
    expect(isLoungeId('vip-privet')).toBe(true)
    expect(isLoungeId('unknown')).toBe(false)

    // Already unlocked monte-carlo stays unlocked even if bankroll drops to 50
    const unlocked = computeUnlockedLounges(
      50,
      makeStats({ unlockedLounges: ['lounge', 'monte-carlo'], peakBankroll: 500, handsPlayed: 2 })
    )
    expect(unlocked).toEqual(['lounge', 'monte-carlo'])
  })

  it('unlocks higher lounges via either bankroll milestone or hands played', () => {
    // Bankroll reaches 3500 -> unlocks monte-carlo (1500) and high-roller (3500)
    expect(computeUnlockedLounges(3500, makeStats())).toEqual([
      'lounge',
      'monte-carlo',
      'high-roller'
    ])

    // Grinding 30 hands unlocks all 4 lounges even at $1000 bankroll
    expect(computeUnlockedLounges(1000, makeStats({ handsPlayed: 30 }))).toEqual([
      'lounge',
      'monte-carlo',
      'high-roller',
      'vip-privet'
    ])
  })

  it('computes capped progress percentages for locked lounges', () => {
    const stats = makeStats({ peakBankroll: 1000, handsPlayed: 3 })
    expect(getLoungeUnlockProgress('lounge', 1000, stats)).toBe(100)
    expect(getLoungeUnlockProgress('monte-carlo', 1000, stats)).toBe(67)
    expect(getLoungeUnlockProgress('vip-privet', 1000, stats)).toBe(13)
  })
})
