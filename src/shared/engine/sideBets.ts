import type { TranslationKey } from '../i18n'
import type {
  Card,
  Rank,
  SideBetOutcomeKind,
  SideBetSettlement,
  SideBetWagers,
  Suit
} from '../types'

function isRedSuit(suit: Suit): boolean {
  return suit === 'hearts' || suit === 'diamonds'
}

function rankOrderHigh(rank: Rank): number {
  switch (rank) {
    case 'A':
      return 14
    case 'K':
      return 13
    case 'Q':
      return 12
    case 'J':
      return 11
    default:
      return Number(rank)
  }
}

function isThreeCardStraight(cards: [Card, Card, Card]): boolean {
  const highVals = cards.map((c) => rankOrderHigh(c.rank))
  const uniqueHigh = new Set(highVals)
  if (uniqueHigh.size !== 3) return false

  const sortedHigh = [...highVals].sort((a, b) => a - b)
  if (sortedHigh[1] === sortedHigh[0] + 1 && sortedHigh[2] === sortedHigh[1] + 1) {
    return true
  }

  // Handle Ace-low straight (A-2-3)
  const lowVals = cards.map((c) => (c.rank === 'A' ? 1 : rankOrderHigh(c.rank)))
  const sortedLow = [...lowVals].sort((a, b) => a - b)
  return sortedLow[1] === sortedLow[0] + 1 && sortedLow[2] === sortedLow[1] + 1
}

export function evaluatePerfectPairs(playerCards: Card[], bet: number): SideBetSettlement {
  if (bet <= 0 || playerCards.length < 2) {
    return {
      type: 'perfectPairs',
      bet: Math.max(0, bet),
      kind: 'none',
      multiplier: 0,
      payout: 0,
      won: false
    }
  }

  const [c1, c2] = playerCards
  if (c1.rank !== c2.rank) {
    return { type: 'perfectPairs', bet, kind: 'none', multiplier: 0, payout: 0, won: false }
  }

  if (c1.suit === c2.suit) {
    return {
      type: 'perfectPairs',
      bet,
      kind: 'perfect-pair',
      multiplier: 25,
      payout: bet * 26,
      won: true
    }
  }

  if (isRedSuit(c1.suit) === isRedSuit(c2.suit)) {
    return {
      type: 'perfectPairs',
      bet,
      kind: 'colored-pair',
      multiplier: 12,
      payout: bet * 13,
      won: true
    }
  }

  return {
    type: 'perfectPairs',
    bet,
    kind: 'mixed-pair',
    multiplier: 6,
    payout: bet * 7,
    won: true
  }
}

export function evaluateTwentyOnePlusThree(
  playerCards: Card[],
  dealerUpcard: Card | undefined,
  bet: number
): SideBetSettlement {
  if (bet <= 0 || playerCards.length < 2 || !dealerUpcard) {
    return {
      type: 'twentyOnePlusThree',
      bet: Math.max(0, bet),
      kind: 'none',
      multiplier: 0,
      payout: 0,
      won: false
    }
  }

  const three: [Card, Card, Card] = [playerCards[0], playerCards[1], dealerUpcard]
  const sameRank = three[0].rank === three[1].rank && three[1].rank === three[2].rank
  const sameSuit = three[0].suit === three[1].suit && three[1].suit === three[2].suit
  const straight = isThreeCardStraight(three)

  if (sameRank && sameSuit) {
    return {
      type: 'twentyOnePlusThree',
      bet,
      kind: 'suited-trips',
      multiplier: 100,
      payout: bet * 101,
      won: true
    }
  }

  if (sameSuit && straight) {
    return {
      type: 'twentyOnePlusThree',
      bet,
      kind: 'straight-flush',
      multiplier: 40,
      payout: bet * 41,
      won: true
    }
  }

  if (sameRank) {
    return {
      type: 'twentyOnePlusThree',
      bet,
      kind: 'three-of-a-kind',
      multiplier: 30,
      payout: bet * 31,
      won: true
    }
  }

  if (straight) {
    return {
      type: 'twentyOnePlusThree',
      bet,
      kind: 'straight',
      multiplier: 10,
      payout: bet * 11,
      won: true
    }
  }

  if (sameSuit) {
    return {
      type: 'twentyOnePlusThree',
      bet,
      kind: 'flush',
      multiplier: 5,
      payout: bet * 6,
      won: true
    }
  }

  return {
    type: 'twentyOnePlusThree',
    bet,
    kind: 'none',
    multiplier: 0,
    payout: 0,
    won: false
  }
}

export function settleSideBets(
  playerCards: Card[],
  dealerUpcard: Card | undefined,
  wagers: SideBetWagers
): SideBetSettlement[] {
  const results: SideBetSettlement[] = []
  if (wagers.perfectPairs > 0) {
    results.push(evaluatePerfectPairs(playerCards, wagers.perfectPairs))
  }
  if (wagers.twentyOnePlusThree > 0) {
    results.push(evaluateTwentyOnePlusThree(playerCards, dealerUpcard, wagers.twentyOnePlusThree))
  }
  return results
}

const OUTCOME_KEYS: Record<SideBetOutcomeKind, TranslationKey> = {
  'perfect-pair': 'sidebet.outcome.perfect-pair',
  'colored-pair': 'sidebet.outcome.colored-pair',
  'mixed-pair': 'sidebet.outcome.mixed-pair',
  'suited-trips': 'sidebet.outcome.suited-trips',
  'straight-flush': 'sidebet.outcome.straight-flush',
  'three-of-a-kind': 'sidebet.outcome.three-of-a-kind',
  straight: 'sidebet.outcome.straight',
  flush: 'sidebet.outcome.flush',
  none: 'sidebet.outcome.none'
}

export function getSideBetOutcomeKey(kind: SideBetOutcomeKind): TranslationKey {
  return OUTCOME_KEYS[kind]
}
