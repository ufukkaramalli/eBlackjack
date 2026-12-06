import type {
  AiPlayStyle,
  AiProfile,
  AiSeatState,
  Card,
  HandOutcome,
  LoungeId
} from '../types'
import { evaluateHand } from './hand'
import { getLoungeDefinition } from './lounges'
import { getBasicStrategyAdvice } from './strategy'

const LOUNGE_AI_PROFILES: Record<LoungeId, [AiProfile, AiProfile]> = {
  lounge: [
    {
      id: 'clara',
      name: 'Clara',
      initials: 'CL',
      accent: 'emerald',
      style: 'conservative',
      betFactor: 2
    },
    {
      id: 'marco',
      name: 'Marco',
      initials: 'MC',
      accent: 'amber',
      style: 'aggressive',
      betFactor: 5
    }
  ],
  'monte-carlo': [
    {
      id: 'vesper',
      name: 'Vesper',
      initials: 'VS',
      accent: 'slate',
      style: 'balanced',
      betFactor: 3
    },
    {
      id: 'julian',
      name: 'Julian',
      initials: 'JL',
      accent: 'amber',
      style: 'aggressive',
      betFactor: 6
    }
  ],
  'high-roller': [
    {
      id: 'elena',
      name: 'Elena',
      initials: 'EL',
      accent: 'emerald',
      style: 'balanced',
      betFactor: 4
    },
    {
      id: 'viktor',
      name: 'Viktor',
      initials: 'VK',
      accent: 'rose',
      style: 'aggressive',
      betFactor: 8
    }
  ],
  'vip-privet': [
    {
      id: 'aurelia',
      name: 'Aurelia',
      initials: 'AU',
      accent: 'amber',
      style: 'conservative',
      betFactor: 4
    },
    {
      id: 'maximilian',
      name: 'Maximus',
      initials: 'MX',
      accent: 'slate',
      style: 'aggressive',
      betFactor: 10
    }
  ]
}

export function getLoungeAiProfiles(loungeId: LoungeId): [AiProfile, AiProfile] {
  return LOUNGE_AI_PROFILES[loungeId] ?? LOUNGE_AI_PROFILES.lounge
}

export function createIdleAiSeats(loungeId: LoungeId): AiSeatState[] {
  const def = getLoungeDefinition(loungeId)
  const [leftProfile, rightProfile] = getLoungeAiProfiles(loungeId)

  const makeSeat = (seat: 'left' | 'right', profile: AiProfile): AiSeatState => ({
    seat,
    profile,
    bet: Math.min(def.maxBet, Math.max(def.minBet, def.minBet * profile.betFactor)),
    cards: [],
    isDoubled: false,
    isActive: false,
    outcome: 'pending',
    lastActionKey: null
  })

  return [makeSeat('left', leftProfile), makeSeat('right', rightProfile)]
}

export function decideAiAction(
  cards: Card[],
  dealerUpcard: Card,
  style: AiPlayStyle,
  canDouble: boolean,
  dealerHitsSoft17: boolean,
  deckCount: 1 | 4 | 6 | 8
): 'hit' | 'stand' | 'double' {
  const evalHand = evaluateHand(cards, { countHidden: true })
  if (evalHand.isBust || evalHand.total >= 21) return 'stand'

  if (style === 'conservative') {
    if (!evalHand.isSoft && evalHand.total >= 16) return 'stand'
    if (evalHand.isSoft && evalHand.total >= 18) return 'stand'
  }

  if (style === 'aggressive') {
    if (canDouble && cards.length === 2 && (evalHand.total === 10 || evalHand.total === 11)) {
      return 'double'
    }
    if (!evalHand.isSoft && evalHand.total === 12) {
      return 'hit'
    }
  }

  const advice = getBasicStrategyAdvice({
    playerCards: cards,
    dealerUpcard,
    canDouble,
    canSplit: false,
    dealerHitsSoft17,
    deckCount
  })

  if (advice.action === 'double') return canDouble ? 'double' : 'hit'
  if (advice.action === 'stand') return 'stand'
  return 'hit'
}

export function settleAiSeat(seat: AiSeatState, dealerCards: Card[]): AiSeatState {
  if (seat.cards.length === 0) return seat

  const handEval = evaluateHand(seat.cards, { countHidden: true })
  const dealerEval = evaluateHand(dealerCards, { countHidden: true })

  let outcome: HandOutcome = 'lose'
  if (handEval.isBust) {
    outcome = 'bust'
  } else if (handEval.isBlackjack && dealerEval.isBlackjack) {
    outcome = 'push'
  } else if (handEval.isBlackjack) {
    outcome = 'blackjack'
  } else if (dealerEval.isBlackjack) {
    outcome = 'lose'
  } else if (dealerEval.isBust) {
    outcome = 'win'
  } else if (handEval.total > dealerEval.total) {
    outcome = 'win'
  } else if (handEval.total === dealerEval.total) {
    outcome = 'push'
  }

  return {
    ...seat,
    isActive: false,
    outcome
  }
}
