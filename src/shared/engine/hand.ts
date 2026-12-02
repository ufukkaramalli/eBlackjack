import type { Card, HandEvaluation, Rank } from '../types'

export function getCardValue(rank: Rank): number {
  if (rank === 'A') return 11
  if (rank === 'K' || rank === 'Q' || rank === 'J') return 10
  return Number(rank)
}

export function evaluateHand(
  cards: Card[],
  options: { countHidden?: boolean; isSplit?: boolean } = {}
): HandEvaluation {
  const { countHidden = true, isSplit = false } = options
  const visibleCards = countHidden ? cards : cards.filter((c) => c.faceUp)

  let hardTotal = 0
  let aceCount = 0

  for (const card of visibleCards) {
    if (card.rank === 'A') {
      aceCount += 1
      hardTotal += 1
    } else {
      hardTotal += getCardValue(card.rank)
    }
  }

  const canUpgradeAce = aceCount > 0 && hardTotal + 10 <= 21
  const total = canUpgradeAce ? hardTotal + 10 : hardTotal
  const isSoft = canUpgradeAce
  const isBlackjack = !isSplit && visibleCards.length === 2 && total === 21
  const isBust = total > 21

  const canSplit =
    visibleCards.length === 2 &&
    getCardValue(visibleCards[0].rank) === getCardValue(visibleCards[1].rank)

  return {
    total,
    hardTotal,
    isSoft,
    isBlackjack,
    isBust,
    canSplit
  }
}

export function formatHandScore(
  cards: Card[],
  options: { countHidden?: boolean; isSplit?: boolean; showDualSoft?: boolean } = {}
): string {
  const { showDualSoft = false, ...evalOpts } = options
  const evaluation = evaluateHand(cards, evalOpts)
  if (evaluation.total === 0) return ''
  if (showDualSoft && evaluation.isSoft && evaluation.total < 21) {
    return `${evaluation.hardTotal} / ${evaluation.total}`
  }
  return String(evaluation.total)
}
