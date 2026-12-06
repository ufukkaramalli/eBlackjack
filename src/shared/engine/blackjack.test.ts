import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, DEFAULT_STATS, type Card, type GameSettings, type Rank, type Suit } from '../types'
import { createCard, createShoe, getCutCardThreshold } from './deck'
import { evaluateHand, formatHandScore } from './hand'
import {
  addBetChip,
  applyRoundToStats,
  canDouble,
  canHit,
  canSplit,
  clearBet,
  createInitialRoundState,
  dealerShouldDraw,
  playDealerToCompletion,
  playerDouble,
  playerHit,
  playerSplit,
  playerStand,
  resolveInsurance,
  setBetAmount,
  startDeal
} from './blackjack'

function cards(...ranks: Rank[]): Card[] {
  const suits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs']
  return ranks.map((rank, i) => createCard(suits[i % suits.length], rank, true))
}

function makeRiggedState(
  shoeTop: Rank[],
  bankroll = 1000,
  settings: GameSettings = DEFAULT_SETTINGS
) {
  // Pad shoe with enough trailing cards so cut card doesn't trigger reshuffle
  const padding = createShoe(settings.deckCount)
  const riggedShoe = [...cards(...shoeTop), ...padding]
  return createInitialRoundState(bankroll, settings, riggedShoe)
}

describe('Hand Evaluation', () => {
  it('handles hard and soft totals with multiple Aces', () => {
    const soft17 = evaluateHand(cards('A', '6'))
    expect(soft17.total).toBe(17)
    expect(soft17.isSoft).toBe(true)
    expect(soft17.isBlackjack).toBe(false)
    expect(formatHandScore(cards('A', '6'), { showDualSoft: true })).toBe('7 / 17')

    const doubleAceNine = evaluateHand(cards('A', 'A', '9'))
    expect(doubleAceNine.total).toBe(21)
    expect(doubleAceNine.isSoft).toBe(true)

    const doubleAceTen = evaluateHand(cards('A', 'A', '10'))
    expect(doubleAceTen.total).toBe(12)
    expect(doubleAceTen.isSoft).toBe(false)
    expect(doubleAceTen.isBust).toBe(false)
  })

  it('distinguishes natural blackjack from 21 after split or 3+ cards', () => {
    expect(evaluateHand(cards('A', 'K')).isBlackjack).toBe(true)
    expect(evaluateHand(cards('A', 'K'), { isSplit: true }).isBlackjack).toBe(false)
    expect(evaluateHand(cards('7', '7', '7')).isBlackjack).toBe(false)
  })

  it('detects bust and split eligibility accurately', () => {
    expect(evaluateHand(cards('K', '9', '5')).isBust).toBe(true)
    expect(evaluateHand(cards('8', '8')).canSplit).toBe(true)
    expect(evaluateHand(cards('K', 'Q')).canSplit).toBe(true)
    expect(evaluateHand(cards('8', '9')).canSplit).toBe(false)
  })

  it('excludes hidden cards when countHidden is false', () => {
    const dealerCards = [createCard('spades', '10', true), createCard('hearts', 'A', false)]
    expect(evaluateHand(dealerCards, { countHidden: false }).total).toBe(10)
    expect(evaluateHand(dealerCards, { countHidden: true }).total).toBe(21)
  })
})

describe('Deck & Shoe', () => {
  it('creates shoe with exact deck count and reasonable cut threshold', () => {
    const shoe6 = createShoe(6)
    expect(shoe6).toHaveLength(312)
    expect(getCutCardThreshold(6)).toBe(62)
    expect(getCutCardThreshold(1)).toBe(15)
  })
})

describe('Blackjack State Machine', () => {
  it('validates betting and chip staging', () => {
    let state = makeRiggedState(['10', '7', '9', '8'], 100)
    state = addBetChip(state, 25)
    expect(state.stagedBet).toBe(25)
    // Cannot exceed bankroll
    state = addBetChip(state, 100)
    expect(state.stagedBet).toBe(25)
    state = clearBet(state)
    expect(state.stagedBet).toBe(0)
    state = setBetAmount(state, 150)
    expect(state.stagedBet).toBe(100)
  })

  it('pays 3:2 on natural blackjack immediately when dealer does not have blackjack', () => {
    // Deal order: P1, D1, P2, D2
    let state = makeRiggedState(['A', '9', 'K', '8'], 1000)
    state = setBetAmount(state, 100)
    state = startDeal(state, DEFAULT_SETTINGS)

    expect(state.phase).toBe('round-over')
    expect(state.playerHands[0].outcome).toBe('blackjack')
    expect(state.playerHands[0].payout).toBe(250)
    expect(state.bankroll).toBe(1150)
    expect(state.dealerCards.every((c) => c.faceUp)).toBe(true)
  })

  it('pushes when both player and dealer have natural blackjack (dealer shows 10)', () => {
    let state = makeRiggedState(['A', 'K', 'Q', 'A'], 1000)
    state = setBetAmount(state, 100)
    state = startDeal(state, DEFAULT_SETTINGS)

    expect(state.phase).toBe('round-over')
    expect(state.playerHands[0].outcome).toBe('push')
    expect(state.bankroll).toBe(1000)
  })

  it('offers insurance when dealer shows Ace and pays 2:1 if dealer has blackjack', () => {
    // P1=10, D1=A, P2=9, D2=K -> dealer has natural BJ
    let state = makeRiggedState(['10', 'A', '9', 'K'], 1000)
    state = setBetAmount(state, 100)
    state = startDeal(state, DEFAULT_SETTINGS)

    expect(state.phase).toBe('insurance')
    state = resolveInsurance(state, true)

    expect(state.phase).toBe('round-over')
    expect(state.insuranceBet).toBe(50)
    expect(state.insuranceOutcome).toBe('won')
    expect(state.playerHands[0].outcome).toBe('lose')
    // Bet 100 lost, Insurance 50 won 2:1 (+100 profit) => bankroll unchanged at 1000
    expect(state.bankroll).toBe(1000)
  })

  it('continues player turn if insurance is taken and dealer has no blackjack', () => {
    // P1=10, D1=A, P2=9, D2=7 -> dealer does NOT have BJ
    let state = makeRiggedState(['10', 'A', '9', '7'], 1000)
    state = setBetAmount(state, 100)
    state = startDeal(state, DEFAULT_SETTINGS)
    expect(state.phase).toBe('insurance')

    state = resolveInsurance(state, true)
    expect(state.phase).toBe('player-turn')
    expect(state.insuranceOutcome).toBe('lost')
    expect(state.bankroll).toBe(850) // 1000 - 100 bet - 50 insurance
  })

  it('handles player bust without dealer drawing', () => {
    // P1=10, D1=6, P2=7, D2=10, Hit=8 => player busts with 25
    let state = makeRiggedState(['10', '6', '7', '10', '8'], 1000)
    state = setBetAmount(state, 100)
    state = startDeal(state, DEFAULT_SETTINGS)
    expect(canHit(state)).toBe(true)

    state = playerHit(state, DEFAULT_SETTINGS)
    expect(state.phase).toBe('round-over')
    expect(state.playerHands[0].outcome).toBe('bust')
    expect(state.dealerCards).toHaveLength(2)
    expect(state.bankroll).toBe(900)
  })

  it('handles double down: doubles bet, draws one card, and settles', () => {
    // P1=5, D1=7, P2=6, D2=10 (dealer 17), Double card=10 (player 21)
    let state = makeRiggedState(['5', '7', '6', '10', '10'], 1000)
    state = setBetAmount(state, 100)
    state = startDeal(state, DEFAULT_SETTINGS)
    expect(canDouble(state)).toBe(true)

    state = playerDouble(state, DEFAULT_SETTINGS)
    expect(state.phase).toBe('dealer-turn')
    expect(state.playerHands[0].bet).toBe(200)
    expect(state.playerHands[0].isDoubled).toBe(true)
    expect(state.bankroll).toBe(800)

    state = playDealerToCompletion(state, DEFAULT_SETTINGS)
    expect(state.phase).toBe('round-over')
    expect(state.playerHands[0].outcome).toBe('win')
    expect(state.bankroll).toBe(1200)
  })

  it('handles split into two independent hands', () => {
    // P1=8, D1=7, P2=8, D2=10 (dealer 17)
    // Split draws: Hand1 gets 10 (18), Hand2 gets 9 (17)
    let state = makeRiggedState(['8', '7', '8', '10', '10', '9'], 1000)
    state = setBetAmount(state, 100)
    state = startDeal(state, DEFAULT_SETTINGS)
    expect(canSplit(state)).toBe(true)

    state = playerSplit(state, DEFAULT_SETTINGS)
    expect(state.playerHands).toHaveLength(2)
    expect(state.bankroll).toBe(800)
    expect(state.activeHandIndex).toBe(0)

    state = playerStand(state) // Stand 18 on Hand 1
    expect(state.activeHandIndex).toBe(1)

    state = playerStand(state) // Stand 17 on Hand 2
    expect(state.phase).toBe('dealer-turn')

    state = playDealerToCompletion(state, DEFAULT_SETTINGS)
    expect(state.phase).toBe('round-over')
    expect(state.playerHands[0].outcome).toBe('win') // 18 vs 17
    expect(state.playerHands[1].outcome).toBe('push') // 17 vs 17
    expect(state.bankroll).toBe(1100) // +100 net
  })

  it('auto-stands split Aces after receiving one card each', () => {
    // P1=A, D1=7, P2=A, D2=10 (dealer 17)
    // Split Ace draws: 10 (21 - not natural BJ) and 9 (20)
    let state = makeRiggedState(['A', '7', 'A', '10', '10', '9'], 1000)
    state = setBetAmount(state, 100)
    state = startDeal(state, DEFAULT_SETTINGS)
    state = playerSplit(state, DEFAULT_SETTINGS)

    expect(state.phase).toBe('dealer-turn')
    state = playDealerToCompletion(state, DEFAULT_SETTINGS)
    // Split Ace + 10 pays 1:1 (win), NOT 3:2 (blackjack)
    expect(state.playerHands[0].outcome).toBe('win')
    expect(state.playerHands[0].payout).toBe(200)
    expect(state.playerHands[1].outcome).toBe('win')
    expect(state.bankroll).toBe(1200)
  })

  it('respects S17 vs H17 dealer rule on soft 17', () => {
    // P1=10, D1=A, P2=8, D2=6 (dealer Soft 17), next card=4 (dealer 21 if H17)
    const s17Settings: GameSettings = { ...DEFAULT_SETTINGS, dealerHitsSoft17: false }
    const h17Settings: GameSettings = { ...DEFAULT_SETTINGS, dealerHitsSoft17: true }

    let s17 = makeRiggedState(['10', 'A', '8', '6', '4'], 1000, s17Settings)
    s17 = setBetAmount(s17, 100)
    s17 = startDeal(s17, s17Settings)
    s17 = resolveInsurance(s17, false)
    s17 = playerStand(s17)
    expect(dealerShouldDraw(s17, s17Settings)).toBe(false)
    s17 = playDealerToCompletion(s17, s17Settings)
    expect(s17.playerHands[0].outcome).toBe('win') // 18 vs 17

    let h17 = makeRiggedState(['10', 'A', '8', '6', '4'], 1000, h17Settings)
    h17 = setBetAmount(h17, 100)
    h17 = startDeal(h17, h17Settings)
    h17 = resolveInsurance(h17, false)
    h17 = playerStand(h17)
    expect(dealerShouldDraw(h17, h17Settings)).toBe(true)
    h17 = playDealerToCompletion(h17, h17Settings)
    expect(h17.playerHands[0].outcome).toBe('lose') // 18 vs 21
  })

  it('updates cumulative stats and history accurately', () => {
    let state = makeRiggedState(['A', '9', 'K', '8'], 1000)
    state = setBetAmount(state, 100)
    state = startDeal(state, DEFAULT_SETTINGS)

    const initialWithStrategy = {
      ...DEFAULT_STATS,
      strategy: {
        decisions: 4,
        correct: 3,
        currentStreak: 2,
        bestStreak: 2,
        mistakesByCategory: { hard: 1, soft: 0, pair: 0, insurance: 0 }
      }
    }
    const stats = applyRoundToStats(initialWithStrategy, state)
    expect(stats.roundsPlayed).toBe(1)
    expect(stats.handsPlayed).toBe(1)
    expect(stats.wins).toBe(1)
    expect(stats.blackjacks).toBe(1)
    expect(stats.netProfit).toBe(150)
    expect(stats.biggestWin).toBe(150)
    expect(stats.currentStreak).toBe(1)
    expect(stats.bestStreak).toBe(1)
    expect(stats.history).toHaveLength(1)
    expect(stats.history[0].bankrollAfter).toBe(1150)
    expect(stats.strategy).toEqual(initialWithStrategy.strategy)
  })

  it('settles staged side bets during startDeal and folds them into stats', () => {
    // Rigged cards cycle suits (spades, hearts, diamonds): P1=7, D1=8, P2=9, D2=10 => 7-8-9 Straight (10:1 on 21+3)
    const state0 = makeRiggedState(['7', '8', '9', '10'], 1000)
    let state = setBetAmount(state0, 100)
    state = {
      ...state,
      stagedSideBets: { perfectPairs: 10, twentyOnePlusThree: 20 }
    }
    state = startDeal(state, DEFAULT_SETTINGS)
    // Bankroll deducted 100 + 10 + 20 = 130 (870), then Straight pays 20 * 11 = 220 => 1090
    expect(state.bankroll).toBe(1090)
    expect(state.sideBetResults).toHaveLength(2)
    expect(state.sideBetResults[0]).toMatchObject({ type: 'perfectPairs', won: false, payout: 0 })
    expect(state.sideBetResults[1]).toMatchObject({
      type: 'twentyOnePlusThree',
      kind: 'straight',
      multiplier: 10,
      payout: 220,
      won: true
    })

    // Complete round: player stands on 16 vs dealer 18 => loses main bet (-100)
    state = playerStand(state)
    state = playDealerToCompletion(state, DEFAULT_SETTINGS)
    const stats = applyRoundToStats(DEFAULT_STATS, state)
    expect(stats.sideBetWins).toBe(1)
    expect(stats.biggestSideBetWin).toBe(220)
    expect(stats.biggestSideBetMultiplier).toBe(10)
    // Total wagered = 100 + 30 = 130, total payout = 0 + 220 => net = +90
    expect(stats.totalWagered).toBe(130)
    expect(stats.netProfit).toBe(90)
    expect(stats.peakBankroll).toBe(1090)
  })
})
