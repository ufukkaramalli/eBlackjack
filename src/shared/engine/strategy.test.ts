import { describe, expect, it } from 'vitest'
import type { Card, Rank, Suit } from '../types'
import { getBasicStrategyAdvice, getInsuranceAdvice } from './strategy'

function card(rank: Rank, suit: Suit = 'spades'): Card {
  return { id: `${suit}-${rank}`, suit, rank, faceUp: true }
}

describe('Basic Strategy advisor', () => {
  it('handles pair splitting rules under DAS and falls back cleanly when split is unavailable', () => {
    expect(
      getBasicStrategyAdvice({
        playerCards: [card('A'), card('A', 'hearts')],
        dealerUpcard: card('10'),
        canDouble: true,
        canSplit: true,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('split')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('8'), card('8', 'hearts')],
        dealerUpcard: card('A'),
        canDouble: true,
        canSplit: true,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('split')

    // Never split 10s or 5s
    expect(
      getBasicStrategyAdvice({
        playerCards: [card('K'), card('Q', 'hearts')],
        dealerUpcard: card('6'),
        canDouble: true,
        canSplit: true,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('stand')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('5'), card('5', 'hearts')],
        dealerUpcard: card('6'),
        canDouble: true,
        canSplit: true,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('double')

    // 9,9 stands vs 7, 10, A and splits vs 2-6, 8-9
    expect(
      getBasicStrategyAdvice({
        playerCards: [card('9'), card('9', 'hearts')],
        dealerUpcard: card('7'),
        canDouble: true,
        canSplit: true,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('stand')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('9'), card('9', 'hearts')],
        dealerUpcard: card('8'),
        canDouble: true,
        canSplit: true,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('split')

    // 4,4 splits vs 5-6 under DAS, falls back to hit (Hard 8) when canSplit is false
    expect(
      getBasicStrategyAdvice({
        playerCards: [card('4'), card('4', 'hearts')],
        dealerUpcard: card('5'),
        canDouble: true,
        canSplit: true,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('split')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('4'), card('4', 'hearts')],
        dealerUpcard: card('5'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('hit')
  })

  it('handles soft totals, H17/S17 differences, and double fallbacks', () => {
    // Soft 18 (A,7) vs 2: H17 => double, S17 => stand
    expect(
      getBasicStrategyAdvice({
        playerCards: [card('A'), card('7')],
        dealerUpcard: card('2'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: true,
        deckCount: 6
      }).action
    ).toBe('double')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('A'), card('7')],
        dealerUpcard: card('2'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('stand')

    // Soft 18 vs 4: double when allowed, stand when canDouble is false (Ds)
    expect(
      getBasicStrategyAdvice({
        playerCards: [card('A'), card('7')],
        dealerUpcard: card('4'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('double')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('A'), card('7'), card('2', 'clubs')],
        dealerUpcard: card('6'),
        canDouble: false,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('stand') // Soft 20 stands

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('A'), card('4'), card('3', 'clubs')],
        dealerUpcard: card('4'),
        canDouble: false,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('stand') // Soft 18 Ds -> stand when canDouble false

    // Soft 19 (A,8) vs 6: H17 => double, S17 => stand
    expect(
      getBasicStrategyAdvice({
        playerCards: [card('A'), card('8')],
        dealerUpcard: card('6'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: true,
        deckCount: 6
      }).action
    ).toBe('double')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('A'), card('8')],
        dealerUpcard: card('6'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('stand')

    // Soft 17 (A,6) vs 3: double when allowed, hit when canDouble false (Dh)
    expect(
      getBasicStrategyAdvice({
        playerCards: [card('A'), card('6')],
        dealerUpcard: card('3'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('double')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('A'), card('6')],
        dealerUpcard: card('3'),
        canDouble: false,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('hit')
  })

  it('handles hard totals including 12 vs 2-6, 11 vs Ace (H17 vs S17), and 9 vs 2 (1-deck vs 6-deck)', () => {
    expect(
      getBasicStrategyAdvice({
        playerCards: [card('10'), card('2')],
        dealerUpcard: card('3'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('hit')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('10'), card('2')],
        dealerUpcard: card('4'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('stand')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('10'), card('6')],
        dealerUpcard: card('10'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('hit')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('6'), card('5')],
        dealerUpcard: card('A'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: true,
        deckCount: 6
      }).action
    ).toBe('double')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('6'), card('5')],
        dealerUpcard: card('A'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('hit')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('6'), card('3')],
        dealerUpcard: card('2'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 1
      }).action
    ).toBe('double')

    expect(
      getBasicStrategyAdvice({
        playerCards: [card('6'), card('3')],
        dealerUpcard: card('2'),
        canDouble: true,
        canSplit: false,
        dealerHitsSoft17: false,
        deckCount: 6
      }).action
    ).toBe('hit')
  })

  it('evaluates insurance using Basic Strategy by default and Hi-Lo +3 deviation when counting is enabled', () => {
    expect(
      getInsuranceAdvice({ cardCountingEnabled: false, trueCount: 4 }).action
    ).toBe('decline-insurance')

    expect(
      getInsuranceAdvice({ cardCountingEnabled: true, trueCount: 2.9 }).action
    ).toBe('decline-insurance')

    expect(
      getInsuranceAdvice({ cardCountingEnabled: true, trueCount: 3 }).action
    ).toBe('take-insurance')
  })

  it('includes handLabel, dealerLabel, and concrete table-card reasoning across hard, soft, pair, and insurance advice', () => {
    const hard16 = getBasicStrategyAdvice({
      playerCards: [card('10'), card('6')],
      dealerUpcard: card('2'),
      canDouble: true,
      canSplit: false,
      dealerHitsSoft17: false,
      deckCount: 6
    })
    expect(hard16.handLabel).toBe('10,6 (16)')
    expect(hard16.dealerLabel).toBe('2')
    expect(hard16.reason).toContain('2')
    expect(hard16.reason).toContain('16')

    const soft18 = getBasicStrategyAdvice({
      playerCards: [card('A'), card('7')],
      dealerUpcard: card('4'),
      canDouble: true,
      canSplit: false,
      dealerHitsSoft17: false,
      deckCount: 6
    })
    expect(soft18.handLabel).toBe('A,7 (Soft 18)')
    expect(soft18.dealerLabel).toBe('4')
    expect(soft18.reason).toContain('4')
    expect(soft18.reason).toContain('Soft 18')

    const pair8 = getBasicStrategyAdvice({
      playerCards: [card('8'), card('8', 'hearts')],
      dealerUpcard: card('A'),
      canDouble: true,
      canSplit: true,
      dealerHitsSoft17: false,
      deckCount: 6
    })
    expect(pair8.handLabel).toBe('8,8 çifti')
    expect(pair8.dealerLabel).toBe('As')
    expect(pair8.reason).toContain('8,8')

    const ins = getInsuranceAdvice({ cardCountingEnabled: false, trueCount: 0 })
    expect(ins.handLabel).toBe('Sigorta')
    expect(ins.dealerLabel).toBe('As')
    expect(ins.reason).toContain('As')
  })

  it('localizes strategy advice labels and reasons across en, de, and la', () => {
    const enAdvice = getBasicStrategyAdvice({
      playerCards: [card('8'), card('8', 'hearts')],
      dealerUpcard: card('A'),
      canDouble: true,
      canSplit: true,
      dealerHitsSoft17: false,
      deckCount: 6,
      locale: 'en'
    })
    expect(enAdvice.label).toBe('Split')
    expect(enAdvice.handLabel).toBe('8,8 pair')
    expect(enAdvice.dealerLabel).toBe('Ace')

    const deAdvice = getBasicStrategyAdvice({
      playerCards: [card('10'), card('6')],
      dealerUpcard: card('10'),
      canDouble: true,
      canSplit: false,
      dealerHitsSoft17: false,
      deckCount: 6,
      locale: 'de'
    })
    expect(deAdvice.label).toBe('Ziehen')
    expect(deAdvice.reason).toContain('10')

    const laIns = getInsuranceAdvice({
      cardCountingEnabled: true,
      trueCount: 4,
      locale: 'la'
    })
    expect(laIns.label).toBe('Cautionem Sume')
    expect(laIns.handLabel).toBe('Cautio')
    expect(laIns.dealerLabel).toBe('As')
  })
})
