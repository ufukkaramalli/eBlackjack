import { describe, expect, it } from 'vitest'
import type { Card, Rank, Suit } from '../types'
import { LOUNGE_ORDER } from './lounges'
import {
  createIdleAiSeats,
  decideAiAction,
  getLoungeAiProfiles,
  settleAiSeat
} from './tablemates'

function card(rank: Rank, suit: Suit = 'spades'): Card {
  return { id: `${rank}-${suit}`, rank, suit, faceUp: true }
}

describe('AI Tablemates engine', () => {
  it('provides distinct lounge character pairs with scaled table bets', () => {
    for (const loungeId of LOUNGE_ORDER) {
      const [left, right] = getLoungeAiProfiles(loungeId)
      expect(left.id).not.toBe(right.id)
      const seats = createIdleAiSeats(loungeId)
      expect(seats).toHaveLength(2)
      expect(seats[0].seat).toBe('left')
      expect(seats[1].seat).toBe('right')
      expect(seats[0].bet).toBeGreaterThan(0)
      expect(seats[1].bet).toBeGreaterThan(seats[0].bet)
    }
  })

  it('adapts hit/stand/double decisions to conservative, balanced, and aggressive styles', () => {
    const dealerSix = card('6')
    const dealerTen = card('10')

    // Conservative stands on Hard 16 vs 10; balanced hits
    expect(
      decideAiAction([card('10'), card('6')], dealerTen, 'conservative', true, false, 6)
    ).toBe('stand')
    expect(
      decideAiAction([card('10'), card('6')], dealerTen, 'balanced', true, false, 6)
    ).toBe('hit')

    // Aggressive hits Hard 12 vs 6 and doubles Hard 10 vs 10 when allowed
    expect(
      decideAiAction([card('10'), card('2')], dealerSix, 'aggressive', true, false, 6)
    ).toBe('hit')
    expect(
      decideAiAction([card('6'), card('4')], dealerTen, 'aggressive', true, false, 6)
    ).toBe('double')
    expect(
      decideAiAction([card('6'), card('4')], dealerTen, 'aggressive', false, false, 6)
    ).toBe('hit')
  })

  it('settles AI hands accurately against dealer outcomes including blackjack and bust', () => {
    const [base] = createIdleAiSeats('lounge')

    const bjSeat = settleAiSeat(
      { ...base, cards: [card('A'), card('K')] },
      [card('10'), card('9')]
    )
    expect(bjSeat.outcome).toBe('blackjack')

    const bustSeat = settleAiSeat(
      { ...base, cards: [card('10'), card('8'), card('7')] },
      [card('10'), card('K'), card('5')]
    )
    expect(bustSeat.outcome).toBe('bust')

    const pushSeat = settleAiSeat(
      { ...base, cards: [card('10'), card('9')] },
      [card('Q'), card('9')]
    )
    expect(pushSeat.outcome).toBe('push')

    const dealerBustWin = settleAiSeat(
      { ...base, cards: [card('10'), card('6')] },
      [card('10'), card('6'), card('10')]
    )
    expect(dealerBustWin.outcome).toBe('win')
  })
})
