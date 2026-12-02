import type { Card, Rank, Suit } from '../types'

export const SUITS: readonly Suit[] = ['spades', 'hearts', 'diamonds', 'clubs']
export const RANKS: readonly Rank[] = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K'
]

let cardUidCounter = 0

export function createCard(suit: Suit, rank: Rank, faceUp = true): Card {
  cardUidCounter += 1
  return {
    id: `${suit}-${rank}-${cardUidCounter}`,
    suit,
    rank,
    faceUp
  }
}

export function shuffleCards(cards: Card[], rng: () => number = Math.random): Card[] {
  const copy = [...cards]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function createShoe(deckCount: number, rng: () => number = Math.random): Card[] {
  const cards: Card[] = []
  for (let d = 0; d < deckCount; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push(createCard(suit, rank, true))
      }
    }
  }
  return shuffleCards(cards, rng)
}

export function getCutCardThreshold(deckCount: number): number {
  const totalCards = deckCount * 52
  return Math.max(15, Math.floor(totalCards * 0.2))
}

export function drawFromShoe(
  shoe: Card[],
  deckCount: number,
  faceUp = true,
  rng: () => number = Math.random
): { card: Card; shoe: Card[]; reshuffled: boolean } {
  let workingShoe = shoe
  let reshuffled = false

  if (workingShoe.length === 0) {
    workingShoe = createShoe(deckCount, rng)
    reshuffled = true
  }

  const [top, ...rest] = workingShoe
  return {
    card: { ...top, faceUp },
    shoe: rest,
    reshuffled
  }
}
