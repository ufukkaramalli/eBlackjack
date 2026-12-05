import type { Card } from '../types'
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
  reason: string
}

export function getStrategyActionLabel(action: StrategyAction): string {
  switch (action) {
    case 'hit':
      return 'Kart Çek'
    case 'stand':
      return 'Kal'
    case 'double':
      return 'İkiye Katla'
    case 'split':
      return 'Böl'
    case 'take-insurance':
      return 'Sigorta Al'
    case 'decline-insurance':
      return 'Sigorta Alma'
  }
}

function dealerLabel(upcard: Card): string {
  return upcard.rank === 'A' ? 'As' : upcard.rank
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
}): StrategyAdvice {
  const { playerCards, dealerUpcard, canDouble, canSplit, dealerHitsSoft17, deckCount } = input
  const dealerVal = getCardValue(dealerUpcard.rank)
  const dLabel = dealerLabel(dealerUpcard)
  const evaluation = evaluateHand(playerCards, { countHidden: true })

  // 1. Pair splitting (with DAS assumed)
  if (
    canSplit &&
    playerCards.length === 2 &&
    getCardValue(playerCards[0].rank) === getCardValue(playerCards[1].rank)
  ) {
    const pairVal = getCardValue(playerCards[0].rank)

    if (pairVal === 11) {
      return {
        action: 'split',
        category: 'pair',
        label: getStrategyActionLabel('split'),
        reason: 'As çifti her zaman bölünür — iki güçlü el kurma şansı'
      }
    }

    if (pairVal === 8) {
      return {
        action: 'split',
        category: 'pair',
        label: getStrategyActionLabel('split'),
        reason: '16 en zayıf eldir — 8 çiftini bölerek iki 18 şansı yarat'
      }
    }

    if (pairVal === 9) {
      if (dealerVal === 7 || dealerVal >= 10) {
        return {
          action: 'stand',
          category: 'pair',
          label: getStrategyActionLabel('stand'),
          reason: `Krupiye ${dLabel} iken 18 ile kalmak bölmekten daha kârlı`
        }
      }
      return {
        action: 'split',
        category: 'pair',
        label: getStrategyActionLabel('split'),
        reason: `Krupiyenin ${dLabel} kartına karşı 9 çiftini bölmek avantajlı`
      }
    }

    if (pairVal === 7 && (dealerVal <= 7 || (deckCount === 1 && dealerVal === 8))) {
      return {
        action: 'split',
        category: 'pair',
        label: getStrategyActionLabel('split'),
        reason: `Krupiyenin zayıf ${dLabel} kartına karşı 7 çifti bölünür`
      }
    }

    if (pairVal === 6 && dealerVal >= 2 && dealerVal <= 6) {
      return {
        action: 'split',
        category: 'pair',
        label: getStrategyActionLabel('split'),
        reason: `Krupiyenin ${dLabel} kartına karşı 6 çifti bölünür`
      }
    }

    if (pairVal === 4 && (dealerVal === 5 || dealerVal === 6)) {
      return {
        action: 'split',
        category: 'pair',
        label: getStrategyActionLabel('split'),
        reason: `Krupiyenin ${dLabel} kartına karşı 4 çifti bölünür`
      }
    }

    if ((pairVal === 2 || pairVal === 3) && dealerVal >= 2 && dealerVal <= 7) {
      return {
        action: 'split',
        category: 'pair',
        label: getStrategyActionLabel('split'),
        reason: `Krupiye ${dLabel} iken küçük çifti bölerek baskıyı artır`
      }
    }
  }

  // 2. Soft totals (hand contains an Ace counted as 11)
  if (evaluation.isSoft) {
    const total = evaluation.total

    if (total >= 20) {
      return {
        action: 'stand',
        category: 'soft',
        label: getStrategyActionLabel('stand'),
        reason: `Soft ${total} güçlü bir eldir — riske atmadan kal`
      }
    }

    if (total === 19) {
      if (dealerHitsSoft17 && dealerVal === 6) {
        const action = resolveDouble(canDouble, 'stand')
        return {
          action,
          category: 'soft',
          label: getStrategyActionLabel(action),
          reason:
            action === 'double'
              ? 'H17 kuralında krupiye 6 açtığında Soft 19 ikiye katlanır'
              : 'Soft 19 güçlü eldir — kal'
        }
      }
      return {
        action: 'stand',
        category: 'soft',
        label: getStrategyActionLabel('stand'),
        reason: 'Soft 19 ile kalmak matematiksel olarak en doğru hamle'
      }
    }

    if (total === 18) {
      if ((dealerVal >= 3 && dealerVal <= 6) || (dealerHitsSoft17 && dealerVal === 2)) {
        const action = resolveDouble(canDouble, 'stand')
        return {
          action,
          category: 'soft',
          label: getStrategyActionLabel(action),
          reason:
            action === 'double'
              ? `Krupiyenin ${dLabel} kartına karşı Soft 18 ikiye katlanır`
              : `İkiye katlama mümkün değilken Soft 18 ile ${dLabel} karşısında kal`
        }
      }
      if (dealerVal === 2 || dealerVal === 7 || dealerVal === 8) {
        return {
          action: 'stand',
          category: 'soft',
          label: getStrategyActionLabel('stand'),
          reason: `Krupiye ${dLabel} iken Soft 18 ile kalmak en dengeli karar`
        }
      }
      return {
        action: 'hit',
        category: 'soft',
        label: getStrategyActionLabel('hit'),
        reason: `Krupiyenin güçlü ${dLabel} kartına karşı 18 yetersiz — batma riski olmadan çek`
      }
    }

    if (total === 17) {
      if ((dealerVal >= 3 && dealerVal <= 6) || (deckCount === 1 && dealerVal === 2)) {
        const action = resolveDouble(canDouble, 'hit')
        return {
          action,
          category: 'soft',
          label: getStrategyActionLabel(action),
          reason:
            action === 'double'
              ? `Krupiyenin ${dLabel} kartına karşı Soft 17 ikiye katlanır`
              : 'Soft 17 iyileştirilebilir eldir — kart çek'
        }
      }
      return {
        action: 'hit',
        category: 'soft',
        label: getStrategyActionLabel('hit'),
        reason: 'Soft 17 ile durulmaz — güvenli biçimde kart çek'
      }
    }

    if (total === 15 || total === 16) {
      if (dealerVal >= 4 && dealerVal <= 6) {
        const action = resolveDouble(canDouble, 'hit')
        return {
          action,
          category: 'soft',
          label: getStrategyActionLabel(action),
          reason:
            action === 'double'
              ? `Krupiyenin zayıf ${dLabel} kartına karşı Soft ${total} ikiye katlanır`
              : `Soft ${total} elini büyütmek için kart çek`
        }
      }
      return {
        action: 'hit',
        category: 'soft',
        label: getStrategyActionLabel('hit'),
        reason: `Soft ${total} batma riski taşımaz — elini güçlendirmek için çek`
      }
    }

    // Soft 13 or 14 (or 12 from A,A when canSplit is false)
    if ((total === 13 || total === 14) && (dealerVal === 5 || dealerVal === 6)) {
      const action = resolveDouble(canDouble, 'hit')
      return {
        action,
        category: 'soft',
        label: getStrategyActionLabel(action),
        reason:
          action === 'double'
            ? `Krupiyenin ${dLabel} kartına karşı Soft ${total} ikiye katlanır`
            : `Soft ${total} elini büyütmek için kart çek`
      }
    }

    return {
      action: 'hit',
      category: 'soft',
      label: getStrategyActionLabel('hit'),
      reason: `Soft ${total} batma riski olmadan iyileştirilebilir — kart çek`
    }
  }

  // 3. Hard totals
  const total = evaluation.total

  if (total >= 17) {
    return {
      action: 'stand',
      category: 'hard',
      label: getStrategyActionLabel('stand'),
      reason: `Hard ${total} üzerinde kart çekmek yüksek batma riski taşır`
    }
  }

  if (total >= 13 && total <= 16) {
    if (dealerVal <= 6) {
      return {
        action: 'stand',
        category: 'hard',
        label: getStrategyActionLabel('stand'),
        reason: `Krupiyenin ${dLabel} kartıyla batma ihtimali yüksek — ${total} ile kal`
      }
    }
    return {
      action: 'hit',
      category: 'hard',
      label: getStrategyActionLabel('hit'),
      reason: `Krupiyenin güçlü ${dLabel} kartına karşı ${total} yetersiz — kart çek`
    }
  }

  if (total === 12) {
    if (dealerVal >= 4 && dealerVal <= 6) {
      return {
        action: 'stand',
        category: 'hard',
        label: getStrategyActionLabel('stand'),
        reason: `Krupiyenin ${dLabel} kartına karşı 12'de kalmak batma riskini önler`
      }
    }
    return {
      action: 'hit',
      category: 'hard',
      label: getStrategyActionLabel('hit'),
      reason: `Krupiye ${dLabel} iken 12'de kalmak zayıf kalır — kart çek`
    }
  }

  if (total === 11) {
    const shouldDouble = dealerVal <= 10 || dealerHitsSoft17 || deckCount === 1
    const action = shouldDouble ? resolveDouble(canDouble, 'hit') : 'hit'
    return {
      action,
      category: 'hard',
      label: getStrategyActionLabel(action),
      reason:
        action === 'double'
          ? '11 en güçlü ikiye katlama elidir'
          : 'S17 çok desteli oyunda krupiye Asına karşı 11 ile kart çekilir'
    }
  }

  if (total === 10) {
    if (dealerVal <= 9) {
      const action = resolveDouble(canDouble, 'hit')
      return {
        action,
        category: 'hard',
        label: getStrategyActionLabel(action),
        reason:
          action === 'double'
            ? `Krupiyenin ${dLabel} kartına karşı 10 ikiye katlanır`
            : '10 güçlü başlangıçtır — kart çek'
      }
    }
    return {
      action: 'hit',
      category: 'hard',
      label: getStrategyActionLabel('hit'),
      reason: `Krupiye ${dLabel} iken 10 ikiye katlanmaz — kart çek`
    }
  }

  if (total === 9) {
    if ((dealerVal >= 3 && dealerVal <= 6) || (deckCount === 1 && dealerVal === 2)) {
      const action = resolveDouble(canDouble, 'hit')
      return {
        action,
        category: 'hard',
        label: getStrategyActionLabel(action),
        reason:
          action === 'double'
            ? `Krupiyenin zayıf ${dLabel} kartına karşı 9 ikiye katlanır`
            : '9 ile elini güçlendirmek için kart çek'
      }
    }
    return {
      action: 'hit',
      category: 'hard',
      label: getStrategyActionLabel('hit'),
      reason: `Krupiye ${dLabel} iken 9 ile normal kart çekilir`
    }
  }

  return {
    action: 'hit',
    category: 'hard',
    label: getStrategyActionLabel('hit'),
    reason: `${total} batma riski taşımaz — kart çek`
  }
}

export function getInsuranceAdvice(options: {
  cardCountingEnabled: boolean
  trueCount: number
}): StrategyAdvice {
  if (options.cardCountingEnabled && options.trueCount >= 3) {
    return {
      action: 'take-insurance',
      category: 'insurance',
      label: getStrategyActionLabel('take-insurance'),
      reason: 'Hi-Lo True Count +3 ve üzeri — sigorta matematiksel olarak kârlı'
    }
  }

  return {
    action: 'decline-insurance',
    category: 'insurance',
    label: getStrategyActionLabel('decline-insurance'),
    reason: 'Temel stratejide sigorta kasa avantajını artırır — alma'
  }
}
