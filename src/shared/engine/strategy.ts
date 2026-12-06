import { t, type Locale, type TranslationKey } from '../i18n'
import type { Card, HandEvaluation } from '../types'
import { evaluateHand, getCardValue } from './hand'

export type StrategyAction =
  | 'hit'
  | 'stand'
  | 'double'
  | 'split'
  | 'take-insurance'
  | 'decline-insurance'

export type StrategyCategory = 'hard' | 'soft' | 'pair' | 'insurance'

export interface StrategyAdvice {
  action: StrategyAction
  category: StrategyCategory
  label: string
  handLabel: string
  dealerLabel: string
  reason: string
}

const ACTION_KEYS: Record<StrategyAction, TranslationKey> = {
  hit: 'strategy.action.hit',
  stand: 'strategy.action.stand',
  double: 'strategy.action.double',
  split: 'strategy.action.split',
  'take-insurance': 'strategy.action.insurance',
  'decline-insurance': 'strategy.action.decline_insurance'
}

export function getStrategyActionLabel(
  action: StrategyAction,
  locale: Locale = 'tr'
): string {
  return t(locale, ACTION_KEYS[action])
}

function formatDealerUpcard(upcard: Card, locale: Locale): string {
  return upcard.rank === 'A' ? t(locale, 'strategy.ace') : upcard.rank
}

function formatHandCardsLabel(
  cards: Card[],
  evaluation: HandEvaluation,
  isPairSplit: boolean,
  locale: Locale
): string {
  const joined = cards.map((c) => c.rank).join(',')
  if (isPairSplit && cards.length === 2) {
    return t(locale, 'strategy.pairHand', {
      rank1: cards[0].rank,
      rank2: cards[1].rank
    })
  }
  if (evaluation.isSoft) {
    return t(locale, 'strategy.softHand', {
      cards: joined,
      total: evaluation.total
    })
  }
  return `${joined} (${evaluation.total})`
}

function resolveDouble(canDouble: boolean, fallback: 'hit' | 'stand'): 'double' | 'hit' | 'stand' {
  return canDouble ? 'double' : fallback
}

export function getBasicStrategyAdvice(input: {
  playerCards: Card[]
  dealerUpcard: Card
  canDouble: boolean
  canSplit: boolean
  dealerHitsSoft17: boolean
  deckCount: 1 | 4 | 6 | 8
  locale?: Locale
}): StrategyAdvice {
  const {
    playerCards,
    dealerUpcard,
    canDouble,
    canSplit,
    dealerHitsSoft17,
    deckCount,
    locale = 'tr'
  } = input
  const dealerVal = getCardValue(dealerUpcard.rank)
  const dLabel = formatDealerUpcard(dealerUpcard, locale)
  const evaluation = evaluateHand(playerCards, { countHidden: true })
  const cardsJoined = playerCards.map((c) => c.rank).join(',')

  const isPair =
    canSplit &&
    playerCards.length === 2 &&
    getCardValue(playerCards[0].rank) === getCardValue(playerCards[1].rank)

  const advise = (
    action: StrategyAction,
    category: StrategyCategory,
    reasonKey: TranslationKey,
    params: Record<string, string | number>,
    asPair = false
  ): StrategyAdvice => ({
    action,
    category,
    label: getStrategyActionLabel(action, locale),
    handLabel: formatHandCardsLabel(playerCards, evaluation, asPair, locale),
    dealerLabel: dLabel,
    reason: t(locale, reasonKey, params)
  })

  // 1. Pair splitting (with DAS assumed)
  if (isPair) {
    const pairVal = getCardValue(playerCards[0].rank)

    if (pairVal === 11) {
      return advise('split', 'pair', 'strategy.reason.pairAces', { cards: cardsJoined }, true)
    }

    if (pairVal === 8) {
      return advise(
        'split',
        'pair',
        'strategy.reason.pair8s',
        { cards: cardsJoined, upcard: dLabel },
        true
      )
    }

    if (pairVal === 9) {
      if (dealerVal === 7 || dealerVal >= 10) {
        return advise(
          'stand',
          'pair',
          'strategy.reason.pair9sStand',
          { cards: cardsJoined, upcard: dLabel },
          true
        )
      }
      return advise(
        'split',
        'pair',
        'strategy.reason.pair9sSplit',
        { cards: cardsJoined, upcard: dLabel },
        true
      )
    }

    if (pairVal === 7 && (dealerVal <= 7 || (deckCount === 1 && dealerVal === 8))) {
      return advise(
        'split',
        'pair',
        'strategy.reason.pair7sSplit',
        { cards: cardsJoined, upcard: dLabel },
        true
      )
    }

    if (pairVal === 6 && dealerVal >= 2 && dealerVal <= 6) {
      return advise(
        'split',
        'pair',
        'strategy.reason.pair6sSplit',
        { cards: cardsJoined, upcard: dLabel },
        true
      )
    }

    if (pairVal === 4 && (dealerVal === 5 || dealerVal === 6)) {
      return advise(
        'split',
        'pair',
        'strategy.reason.pair4sSplit',
        { cards: cardsJoined, upcard: dLabel },
        true
      )
    }

    if ((pairVal === 2 || pairVal === 3) && dealerVal >= 2 && dealerVal <= 7) {
      return advise(
        'split',
        'pair',
        'strategy.reason.pair23sSplit',
        { cards: cardsJoined, upcard: dLabel },
        true
      )
    }
  }

  // 2. Soft totals (hand contains an Ace counted as 11)
  if (evaluation.isSoft) {
    const total = evaluation.total

    if (total >= 20) {
      return advise('stand', 'soft', 'strategy.reason.soft20Plus', {
        cards: cardsJoined,
        total,
        upcard: dLabel
      })
    }

    if (total === 19) {
      if (dealerHitsSoft17 && dealerVal === 6) {
        const action = resolveDouble(canDouble, 'stand')
        return advise(
          action,
          'soft',
          action === 'double' ? 'strategy.reason.soft19Double' : 'strategy.reason.soft19Stand',
          { cards: cardsJoined, upcard: dLabel }
        )
      }
      return advise('stand', 'soft', 'strategy.reason.soft19Stand', {
        cards: cardsJoined,
        upcard: dLabel
      })
    }

    if (total === 18) {
      if ((dealerVal >= 3 && dealerVal <= 6) || (dealerHitsSoft17 && dealerVal === 2)) {
        const action = resolveDouble(canDouble, 'stand')
        return advise(
          action,
          'soft',
          action === 'double'
            ? 'strategy.reason.soft18Double'
            : 'strategy.reason.soft18StandFromDouble',
          { cards: cardsJoined, upcard: dLabel }
        )
      }
      if (dealerVal === 2 || dealerVal === 7 || dealerVal === 8) {
        return advise('stand', 'soft', 'strategy.reason.soft18Stand', {
          cards: cardsJoined,
          upcard: dLabel
        })
      }
      return advise('hit', 'soft', 'strategy.reason.soft18Hit', {
        cards: cardsJoined,
        upcard: dLabel
      })
    }

    if (total === 17) {
      if ((dealerVal >= 3 && dealerVal <= 6) || (deckCount === 1 && dealerVal === 2)) {
        const action = resolveDouble(canDouble, 'hit')
        return advise(
          action,
          'soft',
          action === 'double'
            ? 'strategy.reason.soft17Double'
            : 'strategy.reason.soft17HitFromDouble',
          { cards: cardsJoined, upcard: dLabel }
        )
      }
      return advise('hit', 'soft', 'strategy.reason.soft17Hit', {
        cards: cardsJoined,
        upcard: dLabel
      })
    }

    if (total === 15 || total === 16) {
      if (dealerVal >= 4 && dealerVal <= 6) {
        const action = resolveDouble(canDouble, 'hit')
        return advise(
          action,
          'soft',
          action === 'double'
            ? 'strategy.reason.soft1516Double'
            : 'strategy.reason.soft1516HitFromDouble',
          { cards: cardsJoined, total, upcard: dLabel }
        )
      }
      return advise('hit', 'soft', 'strategy.reason.soft1516Hit', {
        cards: cardsJoined,
        total
      })
    }

    if ((total === 13 || total === 14) && (dealerVal === 5 || dealerVal === 6)) {
      const action = resolveDouble(canDouble, 'hit')
      return advise(
        action,
        'soft',
        action === 'double'
          ? 'strategy.reason.soft1314Double'
          : 'strategy.reason.soft1516HitFromDouble',
        { cards: cardsJoined, total, upcard: dLabel }
      )
    }

    return advise('hit', 'soft', 'strategy.reason.softLowHit', {
      cards: cardsJoined,
      total,
      upcard: dLabel
    })
  }

  // 3. Hard totals
  const total = evaluation.total

  if (total >= 17) {
    return advise('stand', 'hard', 'strategy.reason.hard17Plus', {
      cards: cardsJoined,
      total,
      upcard: dLabel
    })
  }

  if (total >= 13 && total <= 16) {
    if (dealerVal <= 6) {
      return advise('stand', 'hard', 'strategy.reason.hard1316Stand', {
        cards: cardsJoined,
        total,
        upcard: dLabel
      })
    }
    return advise('hit', 'hard', 'strategy.reason.hard1316Hit', {
      cards: cardsJoined,
      total,
      upcard: dLabel
    })
  }

  if (total === 12) {
    if (dealerVal >= 4 && dealerVal <= 6) {
      return advise('stand', 'hard', 'strategy.reason.hard12Stand', {
        cards: cardsJoined,
        upcard: dLabel
      })
    }
    return advise('hit', 'hard', 'strategy.reason.hard12Hit', {
      cards: cardsJoined,
      upcard: dLabel
    })
  }

  if (total === 11) {
    const shouldDouble = dealerVal <= 10 || dealerHitsSoft17 || deckCount === 1
    const action = shouldDouble ? resolveDouble(canDouble, 'hit') : 'hit'
    return advise(
      action,
      'hard',
      action === 'double' ? 'strategy.reason.hard11Double' : 'strategy.reason.hard11Hit',
      { cards: cardsJoined, upcard: dLabel }
    )
  }

  if (total === 10) {
    if (dealerVal <= 9) {
      const action = resolveDouble(canDouble, 'hit')
      return advise(
        action,
        'hard',
        action === 'double' ? 'strategy.reason.hard10Double' : 'strategy.reason.hard10HitStrong',
        { cards: cardsJoined, upcard: dLabel }
      )
    }
    return advise('hit', 'hard', 'strategy.reason.hard10HitVsHigh', {
      cards: cardsJoined,
      upcard: dLabel
    })
  }

  if (total === 9) {
    if ((dealerVal >= 3 && dealerVal <= 6) || (deckCount === 1 && dealerVal === 2)) {
      const action = resolveDouble(canDouble, 'hit')
      return advise(
        action,
        'hard',
        action === 'double' ? 'strategy.reason.hard9Double' : 'strategy.reason.hard9HitFromDouble',
        { cards: cardsJoined, upcard: dLabel }
      )
    }
    return advise('hit', 'hard', 'strategy.reason.hard9Hit', {
      cards: cardsJoined,
      upcard: dLabel
    })
  }

  return advise('hit', 'hard', 'strategy.reason.hardLowHit', {
    cards: cardsJoined,
    total,
    upcard: dLabel
  })
}

export function getInsuranceAdvice(options: {
  cardCountingEnabled: boolean
  trueCount: number
  locale?: Locale
}): StrategyAdvice {
  const locale = options.locale ?? 'tr'
  if (options.cardCountingEnabled && options.trueCount >= 3) {
    return {
      action: 'take-insurance',
      category: 'insurance',
      label: getStrategyActionLabel('take-insurance', locale),
      handLabel: t(locale, 'strategy.insuranceHand'),
      dealerLabel: t(locale, 'strategy.ace'),
      reason: t(locale, 'strategy.reason.insuranceTake')
    }
  }

  return {
    action: 'decline-insurance',
    category: 'insurance',
    label: getStrategyActionLabel('decline-insurance', locale),
    handLabel: t(locale, 'strategy.insuranceHand'),
    dealerLabel: t(locale, 'strategy.ace'),
    reason: t(locale, 'strategy.reason.insuranceDecline')
  }
}
