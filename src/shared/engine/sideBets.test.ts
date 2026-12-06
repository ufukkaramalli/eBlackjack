import { describe, expect, it } from 'vitest'
import type { Card, Rank, Suit } from '../types'
import {
  evaluatePerfectPairs,
  evaluateTwentyOnePlusThree,
  getSideBetOutcomeKey,
  settleSideBets
} from './sideBets'

function card(rank: Rank, suit: Suit): Card {
  return { id: `${rank}-${suit}`, rank, suit, faceUp: true }
}

describe('Side Bets engine (Perfect Pairs & 21+3)', () => {
  it('pays 25:1, 12:1, and 6:1 across Perfect, Colored, and Mixed pairs', () => {
    expect(evaluatePerfectPairs([card('K', 'spades'), card('K', 'spades')], 10)).toMatchObject({
      kind: 'perfect-pair',
      multiplier: 25,
      payout: 260,
      won: true
    })

    expect(evaluatePerfectPairs([card('7', 'hearts'), card('7', 'diamonds')], 20)).toMatchObject({
      kind: 'colored-pair',
      multiplier: 12,
      payout: 260,
      won: true
    })

    expect(evaluatePerfectPairs([card('A', 'clubs'), card('A', 'hearts')], 15)).toMatchObject({
      kind: 'mixed-pair',
      multiplier: 6,
      payout: 105,
      won: true
    })

    expect(evaluatePerfectPairs([card('A', 'spades'), card('K', 'spades')], 10)).toMatchObject({
      kind: 'none',
      multiplier: 0,
      payout: 0,
      won: false
    })
  })

  it('evaluates all 21+3 poker hands including Ace-low and Ace-high straights', () => {
    // Suited Trips 100:1
    expect(
      evaluateTwentyOnePlusThree([card('Q', 'hearts'), card('Q', 'hearts')], card('Q', 'hearts'), 10)
    ).toMatchObject({
      kind: 'suited-trips',
      multiplier: 100,
      payout: 1010,
      won: true
    })

    // Straight Flush (Q-K-A same suit) 40:1
    expect(
      evaluateTwentyOnePlusThree([card('Q', 'spades'), card('A', 'spades')], card('K', 'spades'), 10)
    ).toMatchObject({
      kind: 'straight-flush',
      multiplier: 40,
      payout: 410,
      won: true
    })

    // Three of a Kind (mixed suits) 30:1
    expect(
      evaluateTwentyOnePlusThree([card('8', 'clubs'), card('8', 'hearts')], card('8', 'spades'), 10)
    ).toMatchObject({
      kind: 'three-of-a-kind',
      multiplier: 30,
      payout: 310,
      won: true
    })

    // Ace-low Straight (A-2-3 mixed suits) 10:1
    expect(
      evaluateTwentyOnePlusThree([card('3', 'clubs'), card('A', 'hearts')], card('2', 'spades'), 10)
    ).toMatchObject({
      kind: 'straight',
      multiplier: 10,
      payout: 110,
      won: true
    })

    // Flush 5:1
    expect(
      evaluateTwentyOnePlusThree([card('2', 'diamonds'), card('7', 'diamonds')], card('K', 'diamonds'), 10)
    ).toMatchObject({
      kind: 'flush',
      multiplier: 5,
      payout: 60,
      won: true
    })

    // Duplicate ranks do not count as a straight
    expect(
      evaluateTwentyOnePlusThree([card('4', 'clubs'), card('4', 'hearts')], card('5', 'spades'), 10).won
    ).toBe(false)
  })

  it('settles only active wagers and maps outcome translation keys', () => {
    const settled = settleSideBets([card('9', 'hearts'), card('9', 'diamonds')], card('9', 'clubs'), {
      perfectPairs: 10,
      twentyOnePlusThree: 25
    })
    expect(settled).toHaveLength(2)
    expect(settled[0].kind).toBe('colored-pair')
    expect(settled[1].kind).toBe('three-of-a-kind')
    expect(getSideBetOutcomeKey('suited-trips')).toBe('sidebet.outcome.suited-trips')

    expect(
      settleSideBets([card('9', 'hearts'), card('2', 'clubs')], card('5', 'spades'), {
        perfectPairs: 0,
        twentyOnePlusThree: 0
      })
    ).toEqual([])
  })
})
