import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { Card, Rank, Suit } from '@shared/types'
import { soundManager } from '@renderer/audio/sound'
import { useGameStore } from './gameStore'

function card(id: string, rank: Rank, suit: Suit = 'spades', faceUp = true): Card {
  return { id, rank, suit, faceUp }
}

describe('gameStore VIP lounges, side bets, and badges progression', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.stubGlobal('window', {})
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('stages side bets against availableBalance and clears cleanly', async () => {
    const store = useGameStore()
    await store.init()

    store.setBet(100)
    expect(store.availableBalance).toBe(900)

    store.addSideBet('perfectPairs', 25)
    store.addSideBet('twentyOnePlusThree', 50)
    expect(store.round.stagedSideBets).toEqual({
      perfectPairs: 25,
      twentyOnePlusThree: 50
    })
    expect(store.totalStagedSideBets).toBe(75)
    expect(store.availableBalance).toBe(825)

    // Respects active lounge maxSideBet (100 in Classic Lounge)
    store.addSideBet('perfectPairs', 90)
    expect(store.round.stagedSideBets.perfectPairs).toBe(25)

    store.clearSideBet('perfectPairs')
    expect(store.availableBalance).toBe(850)

    store.clearAllSideBets()
    expect(store.totalStagedSideBets).toBe(0)
    expect(store.availableBalance).toBe(900)
  })

  it('resolves winning Perfect Pair + 21+3 bets on deal and unlocks badges', async () => {
    vi.useFakeTimers()
    const store = useGameStore()
    await store.init()
    store.updateSettings({ animationSpeed: 'fast', aiTablematesEnabled: false })

    // Rig Perfect Pair (K♠ + K♠) + Suited Trips 21+3 (dealer K♠) => 25:1 + 100:1!
    const filler = Array.from({ length: 100 }, (_, i) => card(`f-${i}`, '7', 'clubs'))
    store.round.shoe = [
      card('p1', 'K', 'spades'),
      card('d1', 'K', 'spades'),
      card('p2', 'K', 'spades'),
      card('d2', '8', 'hearts'),
      ...filler
    ]

    store.setBet(100)
    store.addSideBet('perfectPairs', 10)
    store.addSideBet('twentyOnePlusThree', 10)

    const dealPromise = store.deal()
    await vi.runAllTimersAsync()
    await dealPromise

    expect(store.round.sideBetResults).toHaveLength(2)
    expect(store.round.sideBetResults[0]).toMatchObject({
      type: 'perfectPairs',
      kind: 'perfect-pair',
      multiplier: 25,
      payout: 260,
      won: true
    })
    expect(store.round.sideBetResults[1]).toMatchObject({
      type: 'twentyOnePlusThree',
      kind: 'suited-trips',
      multiplier: 100,
      payout: 1010,
      won: true
    })

    // Stand on 20 vs dealer 18 => wins main hand too (+100 net)
    store.stand()
    await vi.runAllTimersAsync()

    // Bankroll = 1000 - 100 - 20 + 260 + 1010 + 200 = 2350
    expect(store.round.bankroll).toBe(2350)
    expect(store.stats.sideBetWins).toBe(2)
    expect(store.stats.biggestSideBetMultiplier).toBe(100)
    expect(store.stats.unlockedBadges).toContain('side-bet-hit')
    expect(store.stats.unlockedBadges).toContain('side-bet-big')
    // Bankroll 2350 unlocks Monte Carlo (threshold 1500)
    expect(store.unlockedLounges).toContain('monte-carlo')
  })

  it('blocks locked lounges and applies theme/rules when switching to an unlocked lounge', async () => {
    const store = useGameStore()
    await store.init()

    expect(store.settings.dealerHitsSoft17).toBe(true)

    // Monte Carlo is initially locked at $1000 bankroll & 0 hands
    store.selectLounge('monte-carlo')
    expect(store.settings.loungeId).toBe('lounge')

    // Unlock Monte Carlo via bankroll >= 1500
    store.round.bankroll = 2000
    expect(store.unlockedLounges).toContain('monte-carlo')

    store.selectLounge('monte-carlo')
    expect(store.settings.loungeId).toBe('monte-carlo')
    expect(store.settings.theme).toBe('midnight')
    expect(store.settings.dealerHitsSoft17).toBe(false)
    expect(store.activeLounge.minBet).toBe(25)
    expect(store.loungeChips).toEqual([25, 50, 100, 500])

    // Enforces lounge minBet ($25) in canDeal
    store.setBet(10)
    expect(store.canDeal).toBe(false)
    store.setBet(25)
    expect(store.canDeal).toBe(true)
  })

  it('starts in lounge lobby, blocks leaving mid-hand, allows leaving after hand, and knocks table on stand', async () => {
    vi.useFakeTimers()
    const knockSpy = vi.spyOn(soundManager, 'playTableKnock')
    const store = useGameStore()
    await store.init()

    expect(store.currentView).toBe('lobby')

    store.enterLounge('lounge')
    expect(store.currentView).toBe('table')

    const filler = Array.from({ length: 100 }, (_, i) => card(`f-${i}`, '7', 'clubs'))
    store.round.shoe = [
      card('p1', '10'),
      card('d1', '9'),
      card('p2', '9'),
      card('d2', '8'),
      ...filler
    ]
    store.updateSettings({ animationSpeed: 'fast', aiTablematesEnabled: false })
    store.setBet(100)
    const p = store.deal()
    await vi.runAllTimersAsync()
    await p

    // Blocked mid-hand during player-turn
    expect(store.round.phase).toBe('player-turn')
    expect(store.canLeaveTable).toBe(false)
    store.leaveTable()
    expect(store.currentView).toBe('table')

    // Stand emits knock-knock sound and settles round
    store.stand()
    expect(knockSpy).toHaveBeenCalledTimes(1)
    await vi.runAllTimersAsync()

    // Can now leave back to lobby
    expect(store.round.phase).toBe('round-over')
    expect(store.canLeaveTable).toBe(true)
    store.leaveTable()
    expect(store.currentView).toBe('lobby')
    expect(store.round.phase).toBe('betting')

    knockSpy.mockRestore()
  })
})
