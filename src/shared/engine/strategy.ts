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

function formatDealerUpcard(upcard: Card): string {
  return upcard.rank === 'A' ? 'As' : upcard.rank
}

function formatHandCardsLabel(
  cards: Card[],
  evaluation: HandEvaluation,
  isPairSplit: boolean
): string {
  const joined = cards.map((c) => c.rank).join(',')
  if (isPairSplit && cards.length === 2) {
    return `${cards[0].rank},${cards[1].rank} çifti`
  }
  if (evaluation.isSoft) {
    return `${joined} (Soft ${evaluation.total})`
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
}): StrategyAdvice {
  const { playerCards, dealerUpcard, canDouble, canSplit, dealerHitsSoft17, deckCount } = input
  const dealerVal = getCardValue(dealerUpcard.rank)
  const dLabel = formatDealerUpcard(dealerUpcard)
  const evaluation = evaluateHand(playerCards, { countHidden: true })
  const cardsJoined = playerCards.map((c) => c.rank).join(',')

  const isPair =
    canSplit &&
    playerCards.length === 2 &&
    getCardValue(playerCards[0].rank) === getCardValue(playerCards[1].rank)

  const advise = (
    action: StrategyAction,
    category: StrategyCategory,
    reason: string,
    asPair = false
  ): StrategyAdvice => ({
    action,
    category,
    label: getStrategyActionLabel(action),
    handLabel: formatHandCardsLabel(playerCards, evaluation, asPair),
    dealerLabel: dLabel,
    reason
  })

  // 1. Pair splitting (with DAS assumed)
  if (isPair) {
    const pairVal = getCardValue(playerCards[0].rank)

    if (pairVal === 11) {
      return advise(
        'split',
        'pair',
        `Elinde ${cardsJoined} varken As çiftini bölmek iki ayrı 11 başlangıcı ile çok yüksek kazanç şansı verir.`,
        true
      )
    }

    if (pairVal === 8) {
      return advise(
        'split',
        'pair',
        `Elinde ${cardsJoined} toplam 16 ile en zayıf eldir — bölerek yerde ${dLabel} varken iki ayrı 18 şansı kurarsın.`,
        true
      )
    }

    if (pairVal === 9) {
      if (dealerVal === 7 || dealerVal >= 10) {
        return advise(
          'stand',
          'pair',
          `Yerde ${dLabel} varken elindeki ${cardsJoined} (18) zaten güçlü; bölüp iki zayıf ele düşmek yerine kal.`,
          true
        )
      }
      return advise(
        'split',
        'pair',
        `Yerde ${dLabel} varken ${cardsJoined} çiftini bölerek iki 19+ el çıkarma avantajını kullan.`,
        true
      )
    }

    if (pairVal === 7 && (dealerVal <= 7 || (deckCount === 1 && dealerVal === 8))) {
      return advise(
        'split',
        'pair',
        `Yerde zayıf ${dLabel} varken ${cardsJoined} (14) ile beklemek yerine bölerek iki ayrı 17 kur.`,
        true
      )
    }

    if (pairVal === 6 && dealerVal >= 2 && dealerVal <= 6) {
      return advise(
        'split',
        'pair',
        `Yerde ${dLabel} (batma adayı) varken ${cardsJoined} (12) elini bölerek iki elden kazanç kovala.`,
        true
      )
    }

    if (pairVal === 4 && (dealerVal === 5 || dealerVal === 6)) {
      return advise(
        'split',
        'pair',
        `Yerde en zayıf kartlardan ${dLabel} varken ${cardsJoined} çiftini bölüp sonrasında ikiye katlama şansı ara.`,
        true
      )
    }

    if ((pairVal === 2 || pairVal === 3) && dealerVal >= 2 && dealerVal <= 7) {
      return advise(
        'split',
        'pair',
        `Yerde ${dLabel} varken ${cardsJoined} çiftini bölmek düşük toplamda baskıyı artırır.`,
        true
      )
    }
  }

  // 2. Soft totals (hand contains an Ace counted as 11)
  if (evaluation.isSoft) {
    const total = evaluation.total

    if (total >= 20) {
      return advise(
        'stand',
        'soft',
        `Elinde ${cardsJoined} (Soft ${total}) zaten neredeyse yenilmez bir el — yerde ${dLabel} olsa da riske atmadan kal.`
      )
    }

    if (total === 19) {
      if (dealerHitsSoft17 && dealerVal === 6) {
        const action = resolveDouble(canDouble, 'stand')
        return advise(
          action,
          'soft',
          action === 'double'
            ? `H17 kuralında yerde 6 (batma adayı) varken Soft 19 (${cardsJoined}) batma riski olmadan ikiye katlanır.`
            : `Elinde Soft 19 (${cardsJoined}) çok güçlü — yerde ${dLabel} varken kal.`
        )
      }
      return advise(
        'stand',
        'soft',
        `Elinde Soft 19 (${cardsJoined}) çok güçlü bir skor — yerde ${dLabel} varken bozmadan kal.`
      )
    }

    if (total === 18) {
      if ((dealerVal >= 3 && dealerVal <= 6) || (dealerHitsSoft17 && dealerVal === 2)) {
        const action = resolveDouble(canDouble, 'stand')
        return advise(
          action,
          'soft',
          action === 'double'
            ? `Yerde zayıf ${dLabel} varken elindeki Soft 18 (${cardsJoined}) batma riski olmadan daha yüksek kazanç için ikiye katlanır.`
            : `İkiye katlama kapalıyken yerde ${dLabel} karşısında Soft 18 (${cardsJoined}) ile kalmak en güvenli seçim.`
        )
      }
      if (dealerVal === 2 || dealerVal === 7 || dealerVal === 8) {
        return advise(
          'stand',
          'soft',
          `Yerde ${dLabel} varken krupiyenin 17–18 yapma ihtimali yüksek — elindeki Soft 18 (${cardsJoined}) ile kal.`
        )
      }
      return advise(
        'hit',
        'soft',
        `Yerde güçlü ${dLabel} varken 18 çoğu elde geride kalır — elindeki ${cardsJoined} (Soft 18) As sayesinde batmaz, kart çek.`
      )
    }

    if (total === 17) {
      if ((dealerVal >= 3 && dealerVal <= 6) || (deckCount === 1 && dealerVal === 2)) {
        const action = resolveDouble(canDouble, 'hit')
        return advise(
          action,
          'soft',
          action === 'double'
            ? `Yerde zayıf ${dLabel} varken Soft 17 (${cardsJoined}) elini iyileştirmek için batma riski olmadan ikiye katlanır.`
            : `Soft 17 (${cardsJoined}) ile durulmaz; As seni korurken kart çekip 18–21 ara.`
        )
      }
      return advise(
        'hit',
        'soft',
        `Yerde ${dLabel} varken 17 kazanmaya yetmez — elindeki ${cardsJoined} (Soft 17) batma riski taşımaz, kart çek.`
      )
    }

    if (total === 15 || total === 16) {
      if (dealerVal >= 4 && dealerVal <= 6) {
        const action = resolveDouble(canDouble, 'hit')
        return advise(
          action,
          'soft',
          action === 'double'
            ? `Yerde ${dLabel} (yüksek batma riski) varken Soft ${total} (${cardsJoined}) ile ikiye katlayıp avantajı büyüt.`
            : `Elinde Soft ${total} (${cardsJoined}) varken batma riski olmadan kart çek.`
        )
      }
      return advise(
        'hit',
        'soft',
        `Elinde Soft ${total} (${cardsJoined}) varken As sayesinde 21'i aşmazsın — elini büyütmek için kart çek.`
      )
    }

    if ((total === 13 || total === 14) && (dealerVal === 5 || dealerVal === 6)) {
      const action = resolveDouble(canDouble, 'hit')
      return advise(
        action,
        'soft',
        action === 'double'
          ? `Yerde zayıf ${dLabel} varken Soft ${total} (${cardsJoined}) elinde batma riski olmadan ikiye katlanır.`
          : `Elinde Soft ${total} (${cardsJoined}) varken batma riski olmadan kart çek.`
      )
    }

    return advise(
      'hit',
      'soft',
      `Elinde Soft ${total} (${cardsJoined}) varken sonraki kartta batma ihtimalin yok — yerde ${dLabel} varken çek.`
    )
  }

  // 3. Hard totals
  const total = evaluation.total

  if (total >= 17) {
    return advise(
      'stand',
      'hard',
      `Elinde ${cardsJoined} (${total}) varken kart çekmek çok yüksek batma riski taşır — yerde ${dLabel} olsa da kal.`
    )
  }

  if (total >= 13 && total <= 16) {
    if (dealerVal <= 6) {
      return advise(
        'stand',
        'hard',
        `Yerde ${dLabel} varken krupiye 17'ye kadar çekmek zorunda ve batma ihtimali yüksek — ${total} (${cardsJoined}) ile riske girme, kal.`
      )
    }
    return advise(
      'hit',
      'hard',
      `Yerde güçlü ${dLabel} varken krupiye muhtemelen 17+ yapacak — ${total} (${cardsJoined}) ile beklemek kaybettirir, kart çek.`
    )
  }

  if (total === 12) {
    if (dealerVal >= 4 && dealerVal <= 6) {
      return advise(
        'stand',
        'hard',
        `Yerde ${dLabel} varken krupiyenin batma ihtimali yüksek — 12 (${cardsJoined}) üzerinde 10 gelip batma riskini alma, kal.`
      )
    }
    return advise(
      'hit',
      'hard',
      `Yerde ${dLabel} varken krupiyenin batma şansı 4–6 kadar yüksek değil — 12 (${cardsJoined}) ile kalmak yerine kart çek.`
    )
  }

  if (total === 11) {
    const shouldDouble = dealerVal <= 10 || dealerHitsSoft17 || deckCount === 1
    const action = shouldDouble ? resolveDouble(canDouble, 'hit') : 'hit'
    return advise(
      action,
      'hard',
      action === 'double'
        ? `Elinde ${cardsJoined} (11) ve yerde ${dLabel} varken 10'luk kartların bolluğu sayesinde 21'e çok yakınsın — ikiye katla.`
        : `S17 çok desteli oyunda yerde As varken 11 (${cardsJoined}) ile ikiye katlamak yerine normal kart çek.`
    )
  }

  if (total === 10) {
    if (dealerVal <= 9) {
      const action = resolveDouble(canDouble, 'hit')
      return advise(
        action,
        'hard',
        action === 'double'
          ? `Yerde ${dLabel} varken elindeki ${cardsJoined} (10) ile 20 yakalama şansın çok yüksek — ikiye katla.`
          : `Elinde ${cardsJoined} (10) güçlü başlangıçtır — yerde ${dLabel} varken kart çek.`
      )
    }
    return advise(
      'hit',
      'hard',
      `Yerde güçlü ${dLabel} varken 10 (${cardsJoined}) ikiye katlanmaz — tek kartla kısıtlamadan kart çek.`
    )
  }

  if (total === 9) {
    if ((dealerVal >= 3 && dealerVal <= 6) || (deckCount === 1 && dealerVal === 2)) {
      const action = resolveDouble(canDouble, 'hit')
      return advise(
        action,
        'hard',
        action === 'double'
          ? `Yerde zayıf ${dLabel} varken 9 (${cardsJoined}) elini 19 yapma şansıyla ikiye katlamak kârlıdır.`
          : `Elinde ${cardsJoined} (9) varken elini büyütmek için kart çek.`
      )
    }
    return advise(
      'hit',
      'hard',
      `Yerde ${dLabel} varken 9 (${cardsJoined}) ile ikiye katlama avantajı yoktur — normal kart çek.`
    )
  }

  return advise(
    'hit',
    'hard',
    `Elinde ${cardsJoined} (${total}) varken hiçbir kart seni 21'in üstüne atmaz — yerde ${dLabel} varken kart çek.`
  )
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
      handLabel: 'Sigorta',
      dealerLabel: 'As',
      reason:
        'Yerde As var ve Hi-Lo True Count +3 üzerinde — destede bol 10’luk kaldığı için sigorta kârlıdır.'
    }
  }

  return {
    action: 'decline-insurance',
    category: 'insurance',
    label: getStrategyActionLabel('decline-insurance'),
    handLabel: 'Sigorta',
    dealerLabel: 'As',
    reason:
      'Yerde As olsa da uzun vadede krupiyenin kapalı kartının 10 olma ihtimali ~%30’dur — sigorta kasa avantajını artırır.'
  }
}
