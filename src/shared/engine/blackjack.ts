import { t, type TranslationKey } from '../i18n'
import type {
  Card,
  GameSettings,
  GameStats,
  HandOutcome,
  LoungeId,
  LoungeStatsSummary,
  PlayerHand,
  RoundHistoryItem,
  RoundState,
  SideBetWagers
} from '../types'
import { createShoe, drawFromShoe, getCutCardThreshold } from './deck'
import { evaluateHand } from './hand'
import { settleSideBets } from './sideBets'

export function emptySideBets(): SideBetWagers {
  return { perfectPairs: 0, twentyOnePlusThree: 0 }
}

export function sumSideBets(wagers: SideBetWagers): number {
  return Math.max(0, wagers.perfectPairs) + Math.max(0, wagers.twentyOnePlusThree)
}

function msgFields(
  key: TranslationKey,
  params?: Record<string, string | number>
): Pick<RoundState, 'message' | 'messageKey' | 'messageParams'> {
  return {
    message: t('tr', key, params),
    messageKey: key,
    messageParams: params
  }
}

const MAX_SPLIT_HANDS = 4
const MAX_HISTORY_ITEMS = 30

let handUidCounter = 0

function nextHandId(): string {
  handUidCounter += 1
  return `hand-${handUidCounter}`
}

export function createInitialRoundState(
  bankroll: number,
  settings: GameSettings,
  existingShoe?: Card[],
  rng: () => number = Math.random
): RoundState {
  const shoeSize = settings.deckCount * 52
  const shoe =
    existingShoe && existingShoe.length > getCutCardThreshold(settings.deckCount)
      ? existingShoe
      : createShoe(settings.deckCount, rng)

  return {
    phase: 'betting',
    shoe,
    shoeSize,
    reshuffledThisRound: false,
    bankroll,
    stagedBet: 0,
    lastBet: 0,
    stagedSideBets: emptySideBets(),
    lastSideBets: emptySideBets(),
    sideBetResults: [],
    dealerCards: [],
    playerHands: [],
    activeHandIndex: 0,
    insuranceBet: 0,
    insuranceOutcome: 'none',
    ...msgFields('engine.betPlacePrompt')
  }
}

export function addBetChip(state: RoundState, chipValue: number): RoundState {
  if (state.phase !== 'betting' && state.phase !== 'round-over') return state
  if (chipValue <= 0) return state

  const baseState = state.phase === 'round-over' ? prepareNextBettingPhase(state) : state
  const maxAddable = baseState.bankroll - baseState.stagedBet - sumSideBets(baseState.stagedSideBets)
  if (maxAddable < chipValue) return baseState

  return {
    ...baseState,
    stagedBet: baseState.stagedBet + chipValue,
    ...msgFields('engine.betReady')
  }
}

export function setBetAmount(state: RoundState, amount: number): RoundState {
  if (state.phase !== 'betting' && state.phase !== 'round-over') return state
  const baseState = state.phase === 'round-over' ? prepareNextBettingPhase(state) : state
  const availableForMain = Math.max(0, baseState.bankroll - sumSideBets(baseState.stagedSideBets))
  const clamped = Math.max(0, Math.min(Math.floor(amount), availableForMain))
  return {
    ...baseState,
    stagedBet: clamped,
    ...msgFields(clamped > 0 ? 'engine.betReady' : 'engine.betPlacePrompt')
  }
}

export function clearBet(state: RoundState): RoundState {
  if (state.phase !== 'betting') return state
  return {
    ...state,
    stagedBet: 0,
    stagedSideBets: emptySideBets(),
    ...msgFields('engine.betPlacePrompt')
  }
}

export function prepareNextBettingPhase(state: RoundState, keepLastBet = false): RoundState {
  const nextBet = keepLastBet ? Math.min(state.lastBet, state.bankroll) : 0
  return {
    ...state,
    phase: 'betting',
    dealerCards: [],
    playerHands: [],
    activeHandIndex: 0,
    insuranceBet: 0,
    insuranceOutcome: 'none',
    reshuffledThisRound: false,
    stagedBet: nextBet,
    stagedSideBets: emptySideBets(),
    sideBetResults: [],
    ...msgFields(nextBet > 0 ? 'engine.betReady' : 'engine.betPlacePrompt')
  }
}

export function startDeal(
  state: RoundState,
  settings: GameSettings,
  rng: () => number = Math.random
): RoundState {
  const baseState = state.phase === 'round-over' ? prepareNextBettingPhase(state, true) : state
  if (baseState.phase !== 'betting') return state
  const sideBetTotal = sumSideBets(baseState.stagedSideBets)
  if (baseState.stagedBet <= 0 || baseState.stagedBet + sideBetTotal > baseState.bankroll) {
    return state
  }

  let shoe = baseState.shoe
  let reshuffledThisRound = false
  const shoeSize = settings.deckCount * 52

  if (shoe.length <= getCutCardThreshold(settings.deckCount)) {
    shoe = createShoe(settings.deckCount, rng)
    reshuffledThisRound = true
  }

  const draw = (faceUp = true): Card => {
    const res = drawFromShoe(shoe, settings.deckCount, faceUp, rng)
    shoe = res.shoe
    if (res.reshuffled) reshuffledThisRound = true
    return res.card
  }

  const p1 = draw(true)
  const d1 = draw(true)
  const p2 = draw(true)
  const d2 = draw(false)

  const bet = baseState.stagedBet
  const sideBetsWagered = { ...baseState.stagedSideBets }
  const sideBetResults = settleSideBets([p1, p2], d1, sideBetsWagered)
  const sideBetPayout = sideBetResults.reduce((sum, res) => sum + res.payout, 0)

  const playerHand: PlayerHand = {
    id: nextHandId(),
    cards: [p1, p2],
    bet,
    isDoubled: false,
    isSplit: false,
    isSplitAces: false,
    isStood: false,
    outcome: 'pending',
    payout: 0
  }

  const nextState: RoundState = {
    ...baseState,
    shoe,
    shoeSize,
    reshuffledThisRound,
    bankroll: baseState.bankroll - bet - sideBetTotal + sideBetPayout,
    stagedBet: 0,
    lastBet: bet,
    stagedSideBets: emptySideBets(),
    lastSideBets: sideBetsWagered,
    sideBetResults,
    dealerCards: [d1, d2],
    playerHands: [playerHand],
    activeHandIndex: 0,
    insuranceBet: 0,
    insuranceOutcome: 'none',
    phase: 'player-turn',
    ...msgFields('engine.yourTurn')
  }

  const playerEval = evaluateHand(playerHand.cards, { countHidden: true })
  const dealerEval = evaluateHand(nextState.dealerCards, { countHidden: true })
  const insuranceCost = Math.floor(bet / 2)

  // Offer insurance when dealer shows Ace and player can afford it
  if (d1.rank === 'A' && insuranceCost > 0 && nextState.bankroll >= insuranceCost) {
    return {
      ...nextState,
      phase: 'insurance',
      ...msgFields('engine.insuranceOffer')
    }
  }

  // Natural blackjack check (dealer peeks on Ace or 10-value, or player has natural BJ)
  if (playerEval.isBlackjack || dealerEval.isBlackjack) {
    const revealed = revealDealerHoleCard(nextState)
    return settleRound(revealed)
  }

  return nextState
}

export function resolveInsurance(state: RoundState, takeInsurance: boolean): RoundState {
  if (state.phase !== 'insurance') return state

  const hand = state.playerHands[0]
  const insuranceCost = Math.floor(hand.bet / 2)
  let bankroll = state.bankroll
  let insuranceBet = 0

  if (takeInsurance && insuranceCost > 0 && bankroll >= insuranceCost) {
    bankroll -= insuranceCost
    insuranceBet = insuranceCost
  }

  const dealerEval = evaluateHand(state.dealerCards, { countHidden: true })
  const playerEval = evaluateHand(hand.cards, { countHidden: true })

  if (dealerEval.isBlackjack) {
    // Insurance pays 2:1 (returns original bet + 2x bet = 3x bet)
    const insuranceReturn = insuranceBet > 0 ? insuranceBet * 3 : 0
    const revealed = revealDealerHoleCard({
      ...state,
      bankroll: bankroll + insuranceReturn,
      insuranceBet,
      insuranceOutcome: insuranceBet > 0 ? 'won' : 'none'
    })
    return settleRound(revealed)
  }

  const afterPeek: RoundState = {
    ...state,
    bankroll,
    insuranceBet,
    insuranceOutcome: insuranceBet > 0 ? 'lost' : 'none',
    phase: 'player-turn',
    ...msgFields(insuranceBet > 0 ? 'engine.noDealerBlackjackTurn' : 'engine.yourTurn')
  }

  if (playerEval.isBlackjack) {
    return settleRound(revealDealerHoleCard(afterPeek))
  }

  return afterPeek
}

export function getActiveHand(state: RoundState): PlayerHand | null {
  if (state.phase !== 'player-turn') return null
  return state.playerHands[state.activeHandIndex] ?? null
}

export function canHit(state: RoundState): boolean {
  const hand = getActiveHand(state)
  if (!hand || hand.isStood || hand.isSplitAces) return false
  const evalResult = evaluateHand(hand.cards)
  return evalResult.total < 21
}

export function canStand(state: RoundState): boolean {
  const hand = getActiveHand(state)
  return Boolean(hand && !hand.isStood)
}

export function canDouble(state: RoundState): boolean {
  const hand = getActiveHand(state)
  if (!hand || hand.isStood || hand.isSplitAces) return false
  return hand.cards.length === 2 && state.bankroll >= hand.bet
}

export function canSplit(state: RoundState): boolean {
  const hand = getActiveHand(state)
  if (!hand || hand.isStood) return false
  if (state.playerHands.length >= MAX_SPLIT_HANDS) return false
  if (state.bankroll < hand.bet) return false
  return evaluateHand(hand.cards).canSplit
}

function advanceTurn(state: RoundState): RoundState {
  for (let i = state.activeHandIndex + 1; i < state.playerHands.length; i++) {
    const candidate = state.playerHands[i]
    const ev = evaluateHand(candidate.cards, { isSplit: candidate.isSplit })
    if (!candidate.isStood && ev.total < 21) {
      return {
        ...state,
        activeHandIndex: i,
        phase: 'player-turn',
        ...msgFields('engine.handTurn', { index: i + 1 })
      }
    }
  }

  // All player hands completed: check if any non-busted hand remains
  const hasLiveHand = state.playerHands.some(
    (h) => !evaluateHand(h.cards, { isSplit: h.isSplit }).isBust
  )

  if (!hasLiveHand) {
    return settleRound(revealDealerHoleCard(state))
  }

  return {
    ...state,
    phase: 'dealer-turn',
    ...msgFields('engine.dealerTurn')
  }
}

export function playerHit(
  state: RoundState,
  settings: GameSettings,
  rng: () => number = Math.random
): RoundState {
  if (!canHit(state)) return state

  const { card, shoe, reshuffled } = drawFromShoe(state.shoe, settings.deckCount, true, rng)
  const hands = state.playerHands.map((hand, idx) => {
    if (idx !== state.activeHandIndex) return hand
    const nextCards = [...hand.cards, card]
    const ev = evaluateHand(nextCards, { isSplit: hand.isSplit })
    return {
      ...hand,
      cards: nextCards,
      isStood: ev.total >= 21,
      outcome: ev.isBust ? ('bust' as HandOutcome) : hand.outcome
    }
  })

  const updated: RoundState = {
    ...state,
    shoe,
    reshuffledThisRound: state.reshuffledThisRound || reshuffled,
    playerHands: hands
  }

  const currentHand = hands[state.activeHandIndex]
  const ev = evaluateHand(currentHand.cards, { isSplit: currentHand.isSplit })
  if (ev.total >= 21) {
    return advanceTurn(updated)
  }

  return updated
}

export function playerStand(state: RoundState): RoundState {
  if (!canStand(state)) return state

  const hands = state.playerHands.map((hand, idx) =>
    idx === state.activeHandIndex ? { ...hand, isStood: true } : hand
  )

  return advanceTurn({
    ...state,
    playerHands: hands
  })
}

export function playerDouble(
  state: RoundState,
  settings: GameSettings,
  rng: () => number = Math.random
): RoundState {
  if (!canDouble(state)) return state

  const active = state.playerHands[state.activeHandIndex]
  const { card, shoe, reshuffled } = drawFromShoe(state.shoe, settings.deckCount, true, rng)

  const hands = state.playerHands.map((hand, idx) => {
    if (idx !== state.activeHandIndex) return hand
    const nextCards = [...hand.cards, card]
    const ev = evaluateHand(nextCards, { isSplit: hand.isSplit })
    return {
      ...hand,
      cards: nextCards,
      bet: hand.bet * 2,
      isDoubled: true,
      isStood: true,
      outcome: ev.isBust ? ('bust' as HandOutcome) : hand.outcome
    }
  })

  return advanceTurn({
    ...state,
    shoe,
    reshuffledThisRound: state.reshuffledThisRound || reshuffled,
    bankroll: state.bankroll - active.bet,
    playerHands: hands
  })
}

export function playerSplit(
  state: RoundState,
  settings: GameSettings,
  rng: () => number = Math.random
): RoundState {
  if (!canSplit(state)) return state

  const active = state.playerHands[state.activeHandIndex]
  const [firstCard, secondCard] = active.cards
  const splittingAces = firstCard.rank === 'A' && secondCard.rank === 'A'

  let shoe = state.shoe
  let reshuffled = state.reshuffledThisRound

  const drawOne = (): Card => {
    const res = drawFromShoe(shoe, settings.deckCount, true, rng)
    shoe = res.shoe
    if (res.reshuffled) reshuffled = true
    return res.card
  }

  const cardForFirst = drawOne()
  const cardForSecond = drawOne()

  const firstEval = evaluateHand([firstCard, cardForFirst], { isSplit: true })
  const secondEval = evaluateHand([secondCard, cardForSecond], { isSplit: true })

  const handA: PlayerHand = {
    id: active.id,
    cards: [firstCard, cardForFirst],
    bet: active.bet,
    isDoubled: false,
    isSplit: true,
    isSplitAces: splittingAces,
    isStood: splittingAces || firstEval.total === 21,
    outcome: 'pending',
    payout: 0
  }

  const handB: PlayerHand = {
    id: nextHandId(),
    cards: [secondCard, cardForSecond],
    bet: active.bet,
    isDoubled: false,
    isSplit: true,
    isSplitAces: splittingAces,
    isStood: splittingAces || secondEval.total === 21,
    outcome: 'pending',
    payout: 0
  }

  const hands = [
    ...state.playerHands.slice(0, state.activeHandIndex),
    handA,
    handB,
    ...state.playerHands.slice(state.activeHandIndex + 1)
  ]

  const updated: RoundState = {
    ...state,
    shoe,
    reshuffledThisRound: reshuffled,
    bankroll: state.bankroll - active.bet,
    playerHands: hands,
    ...msgFields(splittingAces ? 'engine.splitAces' : 'engine.handSplit')
  }

  if (handA.isStood) {
    return advanceTurn(updated)
  }

  return updated
}

export function revealDealerHoleCard(state: RoundState): RoundState {
  const dealerCards = state.dealerCards.map((c) => (c.faceUp ? c : { ...c, faceUp: true }))
  return {
    ...state,
    dealerCards
  }
}

export function dealerShouldDraw(state: RoundState, settings: GameSettings): boolean {
  if (state.phase !== 'dealer-turn') return false

  const hasNonBustNonBjHand = state.playerHands.some((hand) => {
    const ev = evaluateHand(hand.cards, { isSplit: hand.isSplit })
    return !ev.isBust && !ev.isBlackjack
  })

  if (!hasNonBustNonBjHand) return false

  const dealerEval = evaluateHand(state.dealerCards, { countHidden: true })
  if (dealerEval.total < 17) return true
  if (settings.dealerHitsSoft17 && dealerEval.total === 17 && dealerEval.isSoft) return true
  return false
}

export function dealerDrawOne(
  state: RoundState,
  settings: GameSettings,
  rng: () => number = Math.random
): RoundState {
  if (!dealerShouldDraw(state, settings)) return state
  const { card, shoe, reshuffled } = drawFromShoe(state.shoe, settings.deckCount, true, rng)
  return {
    ...state,
    shoe,
    reshuffledThisRound: state.reshuffledThisRound || reshuffled,
    dealerCards: [...state.dealerCards, card]
  }
}

export function playDealerToCompletion(
  state: RoundState,
  settings: GameSettings,
  rng: () => number = Math.random
): RoundState {
  let working = revealDealerHoleCard(state)
  while (dealerShouldDraw(working, settings)) {
    working = dealerDrawOne(working, settings, rng)
  }
  return settleRound(working)
}

export function settleRound(state: RoundState): RoundState {
  const revealed = revealDealerHoleCard(state)
  const dealerEval = evaluateHand(revealed.dealerCards, { countHidden: true })

  let bankroll = revealed.bankroll
  const settledHands: PlayerHand[] = revealed.playerHands.map((hand) => {
    const playerEval = evaluateHand(hand.cards, { isSplit: hand.isSplit })
    let outcome: HandOutcome
    let payout = 0

    if (playerEval.isBust) {
      outcome = 'bust'
      payout = 0
    } else if (playerEval.isBlackjack && dealerEval.isBlackjack) {
      outcome = 'push'
      payout = hand.bet
    } else if (playerEval.isBlackjack) {
      outcome = 'blackjack'
      // 3:2 blackjack payout (bet returned + 1.5x winnings)
      payout = Math.floor(hand.bet * 2.5)
    } else if (dealerEval.isBlackjack) {
      outcome = 'lose'
      payout = 0
    } else if (dealerEval.isBust) {
      outcome = 'win'
      payout = hand.bet * 2
    } else if (playerEval.total > dealerEval.total) {
      outcome = 'win'
      payout = hand.bet * 2
    } else if (playerEval.total < dealerEval.total) {
      outcome = 'lose'
      payout = 0
    } else {
      outcome = 'push'
      payout = hand.bet
    }

    bankroll += payout
    return {
      ...hand,
      isStood: true,
      outcome,
      payout
    }
  })

  const roundMsg = summarizeRoundMessage(settledHands, dealerEval.isBlackjack, dealerEval.isBust)

  return {
    ...revealed,
    bankroll,
    playerHands: settledHands,
    phase: 'round-over',
    ...roundMsg
  }
}

function summarizeRoundMessage(
  hands: PlayerHand[],
  dealerBlackjack: boolean,
  dealerBust: boolean
): Pick<RoundState, 'message' | 'messageKey' | 'messageParams'> {
  if (hands.length === 1) {
    const outcome = hands[0].outcome
    switch (outcome) {
      case 'blackjack':
        return msgFields('engine.roundBlackjack')
      case 'win':
        return msgFields(dealerBust ? 'engine.roundDealerBustWin' : 'engine.roundWin')
      case 'push':
        return msgFields(dealerBlackjack ? 'engine.roundBothBlackjack' : 'engine.roundPush')
      case 'bust':
        return msgFields('engine.roundBust')
      case 'lose':
        return msgFields(dealerBlackjack ? 'engine.roundDealerBlackjack' : 'engine.roundDealerWin')
      default:
        return msgFields('engine.roundFinished')
    }
  }

  const wins = hands.filter((h) => h.outcome === 'win' || h.outcome === 'blackjack').length
  const pushes = hands.filter((h) => h.outcome === 'push').length
  const losses = hands.length - wins - pushes

  if (wins === hands.length) return msgFields('engine.splitAllWin', { wins })
  if (losses === hands.length) return msgFields('engine.splitAllLose')
  return msgFields('engine.splitSummary', { wins, pushes, losses })
}

export function applyRoundToStats(
  stats: GameStats,
  settledState: RoundState,
  loungeId?: LoungeId
): GameStats {
  if (settledState.phase !== 'round-over' || settledState.playerHands.length === 0) {
    return stats
  }

  const totalHandBets = settledState.playerHands.reduce((sum, h) => sum + h.bet, 0)
  const totalHandPayouts = settledState.playerHands.reduce((sum, h) => sum + h.payout, 0)
  const insuranceReturn =
    settledState.insuranceOutcome === 'won' ? settledState.insuranceBet * 3 : 0
  const sideBetStakes = settledState.sideBetResults.reduce((sum, s) => sum + s.bet, 0)
  const sideBetPayouts = settledState.sideBetResults.reduce((sum, s) => sum + s.payout, 0)
  const wonSideBets = settledState.sideBetResults.filter((s) => s.won)

  const totalBet = totalHandBets + settledState.insuranceBet + sideBetStakes
  const totalPayout = totalHandPayouts + insuranceReturn + sideBetPayouts
  const net = totalPayout - totalBet

  let wins = stats.wins
  let losses = stats.losses
  let pushes = stats.pushes
  let blackjacks = stats.blackjacks
  let roundWins = 0

  for (const hand of settledState.playerHands) {
    if (hand.outcome === 'blackjack') {
      wins += 1
      blackjacks += 1
      roundWins += 1
    } else if (hand.outcome === 'win') {
      wins += 1
      roundWins += 1
    } else if (hand.outcome === 'push') {
      pushes += 1
    } else if (hand.outcome === 'lose' || hand.outcome === 'bust') {
      losses += 1
    }
  }

  let currentStreak = stats.currentStreak
  if (net > 0) {
    currentStreak = currentStreak >= 0 ? currentStreak + 1 : 1
  } else if (net < 0) {
    currentStreak = currentStreak <= 0 ? currentStreak - 1 : -1
  }

  const bestStreak = Math.max(stats.bestStreak, currentStreak > 0 ? currentStreak : 0)
  const biggestWin = net > stats.biggestWin ? net : stats.biggestWin
  const dealerTotal = evaluateHand(settledState.dealerCards, { countHidden: true }).total

  const historyItem: RoundHistoryItem = {
    id: `round-${Date.now()}-${stats.roundsPlayed + 1}`,
    timestamp: Date.now(),
    totalBet,
    totalPayout,
    net,
    outcomes: settledState.playerHands.map((h) => h.outcome),
    dealerTotal,
    bankrollAfter: settledState.bankroll,
    ...(loungeId ? { loungeId } : {})
  }

  const nextByLounge: Partial<Record<LoungeId, LoungeStatsSummary>> = {}
  if (stats.byLounge) {
    for (const [key, summary] of Object.entries(stats.byLounge)) {
      if (summary) {
        nextByLounge[key as LoungeId] = { ...summary }
      }
    }
  }
  if (loungeId) {
    const prevLounge = nextByLounge[loungeId] ?? { hands: 0, wins: 0, net: 0 }
    nextByLounge[loungeId] = {
      hands: prevLounge.hands + settledState.playerHands.length,
      wins: prevLounge.wins + roundWins,
      net: prevLounge.net + net
    }
  }

  const maxSideWinPayout = wonSideBets.reduce((max, s) => Math.max(max, s.payout), 0)
  const maxSideWinMult = wonSideBets.reduce((max, s) => Math.max(max, s.multiplier), 0)

  return {
    roundsPlayed: stats.roundsPlayed + 1,
    handsPlayed: stats.handsPlayed + settledState.playerHands.length,
    wins,
    losses,
    pushes,
    blackjacks,
    biggestWin,
    totalWagered: stats.totalWagered + totalBet,
    netProfit: stats.netProfit + net,
    currentStreak,
    bestStreak,
    peakBankroll: Math.max(stats.peakBankroll ?? 0, settledState.bankroll),
    unlockedLounges: [...(stats.unlockedLounges ?? ['lounge'])],
    unlockedBadges: [...(stats.unlockedBadges ?? [])],
    sideBetWins: (stats.sideBetWins ?? 0) + wonSideBets.length,
    biggestSideBetWin: Math.max(stats.biggestSideBetWin ?? 0, maxSideWinPayout),
    biggestSideBetMultiplier: Math.max(stats.biggestSideBetMultiplier ?? 0, maxSideWinMult),
    byLounge: nextByLounge,
    history: [historyItem, ...stats.history].slice(0, MAX_HISTORY_ITEMS),
    strategy: {
      ...stats.strategy,
      mistakesByCategory: { ...stats.strategy.mistakesByCategory }
    }
  }
}
