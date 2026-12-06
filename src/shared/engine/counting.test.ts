import { describe, expect, it } from 'vitest'
import type { Card, Rank } from '../types'
import { RANKS, createShoe } from './deck'
import {
  computeHiLoSnapshot,
  getHiLoCardValue,
  updateRunningCountFromVisibleCards
} from './counting'

function card(id: string, rank: Rank, faceUp = true): Card {
  return { id, suit: 'spades', rank, faceUp }
}

describe('Hi-Lo card counting engine', () => {
  it('assigns +1, 0, and -1 across all 13 ranks and balances a full 52-card deck to 0', () => {
    const expected: Record<Rank, -1 | 0 | 1> = {
      '2': 1,
      '3': 1,
      '4': 1,
      '5': 1,
      '6': 1,
      '7': 0,
      '8': 0,
      '9': 0,
      '10': -1,
      J: -1,
      Q: -1,
      K: -1,
      A: -1
    }

    for (const rank of RANKS) {
      expect(getHiLoCardValue(rank)).toBe(expected[rank])
    }

    const fullDeck = createShoe(1)
    const sum = fullDeck.reduce((acc, c) => acc + getHiLoCardValue(c.rank), 0)
    expect(sum).toBe(0)
  })

  it('skips face-down hole cards, counts newly revealed cards once, and never double-counts', () => {
    const seen = new Set<string>()
    const p1 = card('c1', '5', true) // +1
    const d1 = card('c2', 'K', true) // -1
    const p2 = card('c3', '2', true) // +1
    const d2Hidden = card('c4', 'A', false) // hidden (-1 only after flip)

    const first = updateRunningCountFromVisibleCards(0, seen, [p1, d1, p2, d2Hidden])
    expect(first.runningCount).toBe(1)
    expect(first.newlyCounted).toBe(3)
    expect(seen.has('c4')).toBe(false)

    // Calling again with same cards must be idempotent
    const second = updateRunningCountFromVisibleCards(first.runningCount, seen, [
      p1,
      d1,
      p2,
      d2Hidden
    ])
    expect(second.runningCount).toBe(1)
    expect(second.newlyCounted).toBe(0)

    // Revealing dealer hole card counts it once
    const d2Revealed = { ...d2Hidden, faceUp: true }
    const third = updateRunningCountFromVisibleCards(second.runningCount, seen, [
      p1,
      d1,
      p2,
      d2Revealed
    ])
    expect(third.runningCount).toBe(0)
    expect(third.newlyCounted).toBe(1)
  })

  it('computes True Count with a 0.5-deck floor, normalizes -0, and classifies player/house advantage', () => {
    expect(computeHiLoSnapshot(0, 260)).toEqual({
      runningCount: 0,
      trueCount: 0,
      remainingDecks: 5,
      advantage: 'neutral',
      betMultiplierHint: '1x standart'
    })

    // -0 normalization when RC = 0 / small negative rounding
    expect(Object.is(computeHiLoSnapshot(-0, 104).trueCount, -0)).toBe(false)

    // RC +4 with 104 cards (2.0 decks) => TC +2.0 (player advantage, 2x-3x)
    expect(computeHiLoSnapshot(4, 104)).toEqual({
      runningCount: 4,
      trueCount: 2,
      remainingDecks: 2,
      advantage: 'player',
      betMultiplierHint: '2x–3x bahis'
    })

    // RC +6 with 52 cards (1.0 deck) => TC +6.0 (4x bet)
    expect(computeHiLoSnapshot(6, 52)).toEqual({
      runningCount: 6,
      trueCount: 6,
      remainingDecks: 1,
      advantage: 'player',
      betMultiplierHint: '4x bahis'
    })

    // Floor at 0.5 decks when only 10 cards remain
    const nearEnd = computeHiLoSnapshot(-2, 10)
    expect(nearEnd.remainingDecks).toBe(0.5)
    expect(nearEnd.trueCount).toBe(-4)
    expect(nearEnd.advantage).toBe('house')
    expect(nearEnd.betMultiplierHint).toBe('1x minimum')
  })

  it('localizes betMultiplierHint across tr, en, de, and la', () => {
    expect(computeHiLoSnapshot(0, 260, 'en').betMultiplierHint).toBe('1x standard')
    expect(computeHiLoSnapshot(4, 104, 'en').betMultiplierHint).toBe('2x–3x bet')
    expect(computeHiLoSnapshot(6, 52, 'de').betMultiplierHint).toBe('4x Einsatz')
    expect(computeHiLoSnapshot(-2, 10, 'la').betMultiplierHint).toBe('1x minima')
    expect(computeHiLoSnapshot(4, 104, 'la').betMultiplierHint).toBe('2x–3x sors')
  })
})
