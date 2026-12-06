import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { Card, Rank, Suit } from '@shared/types'
import { useGameStore } from './gameStore'

function card(id: string, rank: Rank, suit: Suit = 'spades', faceUp = true): Card {
  return { id, rank, suit, faceUp }
}

describe('gameStore AI tablemates integration & Hi-Lo counting sync', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.stubGlobal('window', {})
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('deals 2 cards to each AI seat, counts their exposed cards into Hi-Lo RC, and plays their turns before dealer reveal', async () => {
    vi.useFakeTimers()
    const store = useGameStore()
    await store.init()
    store.updateSettings({ animationSpeed: 'fast', aiTablematesEnabled: true })

    // Draw order:
    // Player/Dealer: P1=8(0), D1=6(+1), P2=10(-1), D2=10(-1, hidden until reveal)
    // Left AI (Clara, conservative): 10(-1), 6(+1) => 16 (stands vs 10/6 because conservative >=16 stands!)
    // Right AI (Marco, aggressive): 5(+1), 6(+1) => 11 (doubles on 11 and draws 10(-1) => 21!)
    // Dealer hole reveal: D2=10(-1) => 16, draws filler 7(0) => bust? Wait 6+10=16, draws 5(+1)=21!
    const filler = Array.from({ length: 100 }, (_, i) => card(`f-${i}`, '5', 'clubs'))
    store.round.shoe = [
      card('p1', '8'),
      card('d1', '6'),
      card('p2', '10'),
      card('d2', '10'),
      card('al1', '10'),
      card('al2', '6'),
      card('ar1', '5'),
      card('ar2', '6'),
      card('ar3', '10'), // Marco double draw (-1)
      ...filler
    ]

    store.setBet(100)
    const dealPromise = store.deal()
    await vi.runAllTimersAsync()
    await dealPromise

    expect(store.round.phase).toBe('player-turn')
    expect(store.aiSeats[0].cards).toHaveLength(2)
    expect(store.aiSeats[1].cards).toHaveLength(2)

    // Visible cards after deal:
    // P1(8:0) + D1(6:+1) + P2(10:-1) + AL1(10:-1) + AL2(6:+1) + AR1(5:+1) + AR2(6:+1) = +2
    expect(store.runningCount).toBe(2)

    // Stand -> AI turns run, then dealer reveals D2 and draws
    store.stand()
    await vi.runAllTimersAsync()

    expect(store.round.phase).toBe('round-over')
    // Clara (conservative) stood on 16
    expect(store.aiSeats[0].cards).toHaveLength(2)
    expect(store.aiSeats[0].lastActionKey).toBe('ai.action.stand')
    // Marco (aggressive) doubled 11, drew 10 -> 21!
    expect(store.aiSeats[1].isDoubled).toBe(true)
    expect(store.aiSeats[1].cards).toHaveLength(3)
    expect(store.aiSeats[1].lastActionKey).toBe('ai.action.double')
    expect(store.aiSeats[1].outcome).not.toBe('pending')

    // Visible cards at end:
    // deal (+2) + AR3(10:-1 => +1) + D2(10:-1 => 0) + filler(5:+1 => +1) = +1
    expect(store.runningCount).toBe(1)
  })

  it('swaps AI tablemate characters on lounge switch and clears cards when toggled off', async () => {
    const store = useGameStore()
    await store.init()

    expect(store.aiSeats.map((s) => s.profile.name)).toEqual(['Clara', 'Marco'])

    store.round.bankroll = 5000
    store.selectLounge('monte-carlo')
    expect(store.aiSeats.map((s) => s.profile.name)).toEqual(['Vesper', 'Julian'])

    store.toggleAiTablemates()
    expect(store.settings.aiTablematesEnabled).toBe(false)
    expect(store.aiSeats.every((s) => s.cards.length === 0)).toBe(true)
  })
})
