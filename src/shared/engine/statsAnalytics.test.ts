import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, DEFAULT_STATS, type Card, type RoundHistoryItem, type RoundState } from '../types'
import { applyRoundToStats } from './blackjack'
import {
  computeOutcomeDistribution,
  computeRoiPercent,
  computeStrategyGrade,
  filterHistoryItems,
  findWeakestMistakeCategory
} from './statsAnalytics'

function c(id: string, rank: Card['rank']): Card {
  return { id, suit: 'spades', rank, faceUp: true }
}

describe('statsAnalytics helpers and per-lounge tracking', () => {
  it('computes ROI percentage safely', () => {
    expect(computeRoiPercent(0, 0)).toBeNull()
    expect(computeRoiPercent(125, 1000)).toBe(12.5)
    expect(computeRoiPercent(-75, 500)).toBe(-15)
  })

  it('computes letter grades only once >= 3 strategy decisions exist', () => {
    expect(computeStrategyGrade(null, 0)).toBeNull()
    expect(computeStrategyGrade(100, 2)).toBeNull()
    expect(computeStrategyGrade(96, 10)).toBe('S')
    expect(computeStrategyGrade(88, 10)).toBe('A')
    expect(computeStrategyGrade(78, 10)).toBe('B')
    expect(computeStrategyGrade(62, 10)).toBe('C')
    expect(computeStrategyGrade(40, 10)).toBe('D')
  })

  it('identifies the weakest strategy mistake category or null when spotless', () => {
    expect(findWeakestMistakeCategory({ hard: 0, soft: 0, pair: 0, insurance: 0 })).toBeNull()
    expect(findWeakestMistakeCategory({ hard: 2, soft: 5, pair: 1, insurance: 0 })).toBe('soft')
    expect(findWeakestMistakeCategory({ hard: 1, soft: 1, pair: 3, insurance: 2 })).toBe('pair')
  })

  it('computes outcome distribution splitting blackjacks from regular wins', () => {
    expect(computeOutcomeDistribution({ wins: 0, pushes: 0, losses: 0, blackjacks: 0 }).total).toBe(0)

    const dist = computeOutcomeDistribution({ wins: 5, pushes: 1, losses: 4, blackjacks: 2 })
    expect(dist).toEqual({
      total: 10,
      blackjacks: 2,
      regularWins: 3,
      pushes: 1,
      losses: 4,
      bjPct: 20,
      winPct: 30,
      pushPct: 10,
      lossPct: 40
    })
  })

  it('filters round history by win, loss, blackjack, and all', () => {
    const items: RoundHistoryItem[] = [
      { id: '1', timestamp: 1, totalBet: 100, totalPayout: 250, net: 150, outcomes: ['blackjack'], dealerTotal: 19 },
      { id: '2', timestamp: 2, totalBet: 100, totalPayout: 200, net: 100, outcomes: ['win'], dealerTotal: 18 },
      { id: '3', timestamp: 3, totalBet: 100, totalPayout: 0, net: -100, outcomes: ['bust'], dealerTotal: 17 },
      { id: '4', timestamp: 4, totalBet: 100, totalPayout: 100, net: 0, outcomes: ['push'], dealerTotal: 20 }
    ]

    expect(filterHistoryItems(items, 'all')).toHaveLength(4)
    expect(filterHistoryItems(items, 'win').map((i) => i.id)).toEqual(['1', '2'])
    expect(filterHistoryItems(items, 'loss').map((i) => i.id)).toEqual(['3'])
    expect(filterHistoryItems(items, 'blackjack').map((i) => i.id)).toEqual(['1'])
  })

  it('tracks per-lounge hands/wins/net and stamps loungeId on history entries', () => {
    const settledRound: RoundState = {
      phase: 'round-over',
      shoe: [],
      shoeSize: 312,
      reshuffledThisRound: false,
      bankroll: 1650,
      stagedBet: 0,
      lastBet: 100,
      stagedSideBets: { perfectPairs: 0, twentyOnePlusThree: 0 },
      lastSideBets: { perfectPairs: 0, twentyOnePlusThree: 0 },
      sideBetResults: [],
      dealerCards: [c('d1', '9'), c('d2', '8')],
      playerHands: [
        {
          id: 'h1',
          cards: [c('p1', 'A'), c('p2', 'K')],
          bet: 100,
          isSplit: false,
          isDoubled: false,
          isStood: true,
          isSplitAces: false,
          outcome: 'blackjack',
          payout: 250
        }
      ],
      activeHandIndex: 0,
      insuranceBet: 0,
      insuranceOutcome: 'none',
      message: DEFAULT_SETTINGS.locale
    }

    const next = applyRoundToStats(DEFAULT_STATS, settledRound, 'monte-carlo')
    expect(next.history[0].loungeId).toBe('monte-carlo')
    expect(next.byLounge?.['monte-carlo']).toEqual({
      hands: 1,
      wins: 1,
      net: 150
    })
  })
})
