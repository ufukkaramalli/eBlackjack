import type { Rank, Suit } from '@shared/types'

export interface PipPosition {
  x: number
  y: number
  inverted: boolean
}

export type SuitColorTone = 'dark' | 'red'
export type CourtArtKey = 'j-dark' | 'j-red' | 'q-dark' | 'q-red' | 'k-dark' | 'k-red'

const PIP_LAYOUTS: Partial<Record<Rank, readonly PipPosition[]>> = {
  '2': [
    { x: 50, y: 18, inverted: false },
    { x: 50, y: 82, inverted: true }
  ],
  '3': [
    { x: 50, y: 18, inverted: false },
    { x: 50, y: 50, inverted: false },
    { x: 50, y: 82, inverted: true }
  ],
  '4': [
    { x: 28, y: 18, inverted: false },
    { x: 72, y: 18, inverted: false },
    { x: 28, y: 82, inverted: true },
    { x: 72, y: 82, inverted: true }
  ],
  '5': [
    { x: 28, y: 18, inverted: false },
    { x: 72, y: 18, inverted: false },
    { x: 50, y: 50, inverted: false },
    { x: 28, y: 82, inverted: true },
    { x: 72, y: 82, inverted: true }
  ],
  '6': [
    { x: 28, y: 18, inverted: false },
    { x: 72, y: 18, inverted: false },
    { x: 28, y: 50, inverted: false },
    { x: 72, y: 50, inverted: false },
    { x: 28, y: 82, inverted: true },
    { x: 72, y: 82, inverted: true }
  ],
  '7': [
    { x: 28, y: 18, inverted: false },
    { x: 72, y: 18, inverted: false },
    { x: 50, y: 34, inverted: false },
    { x: 28, y: 50, inverted: false },
    { x: 72, y: 50, inverted: false },
    { x: 28, y: 82, inverted: true },
    { x: 72, y: 82, inverted: true }
  ],
  '8': [
    { x: 28, y: 18, inverted: false },
    { x: 72, y: 18, inverted: false },
    { x: 50, y: 34, inverted: false },
    { x: 28, y: 50, inverted: false },
    { x: 72, y: 50, inverted: false },
    { x: 50, y: 66, inverted: true },
    { x: 28, y: 82, inverted: true },
    { x: 72, y: 82, inverted: true }
  ],
  '9': [
    { x: 28, y: 16, inverted: false },
    { x: 72, y: 16, inverted: false },
    { x: 28, y: 38, inverted: false },
    { x: 72, y: 38, inverted: false },
    { x: 50, y: 50, inverted: false },
    { x: 28, y: 62, inverted: true },
    { x: 72, y: 62, inverted: true },
    { x: 28, y: 84, inverted: true },
    { x: 72, y: 84, inverted: true }
  ],
  '10': [
    { x: 28, y: 16, inverted: false },
    { x: 72, y: 16, inverted: false },
    { x: 50, y: 28, inverted: false },
    { x: 28, y: 39, inverted: false },
    { x: 72, y: 39, inverted: false },
    { x: 28, y: 61, inverted: true },
    { x: 72, y: 61, inverted: true },
    { x: 50, y: 72, inverted: true },
    { x: 28, y: 84, inverted: true },
    { x: 72, y: 84, inverted: true }
  ]
}

/**
 * Custom architectural-geometric suit silhouettes (viewBox 0 0 24 24).
 */
export const SUIT_SVG_PATHS: Record<Suit, string> = {
  spades:
    'M12 1.6 L19.6 10.2 C21.2 12.1 21.1 15.1 19.1 16.7 C17.3 18.1 14.7 17.8 13.3 16.1 L13.1 16.1 L15.5 22.2 L8.5 22.2 L10.9 16.1 L10.7 16.1 C9.3 17.8 6.7 18.1 4.9 16.7 C2.9 15.1 2.8 12.1 4.4 10.2 Z',
  hearts:
    'M12 22 L3.4 12.4 C1.7 10.4 1.9 7.1 3.9 5.3 C5.9 3.5 9.1 3.8 10.9 5.8 L12 7.1 L13.1 5.8 C14.9 3.8 18.1 3.5 20.1 5.3 C22.1 7.1 22.3 10.4 20.6 12.4 Z',
  diamonds: 'M12 1.6 L20.4 12 L12 22.4 L3.6 12 Z',
  clubs:
    'M12 2.4 C14.5 2.4 16.4 4.3 16.4 6.7 C16.4 8.2 15.6 9.5 14.5 10.3 C15.3 9.9 16.2 9.7 17.2 9.7 C19.6 9.7 21.5 11.6 21.5 14 C21.5 16.4 19.6 18.2 17.2 18.2 C15.4 18.2 13.9 17.2 13.2 15.7 L15.4 22.2 L8.6 22.2 L10.8 15.7 C10.1 17.2 8.6 18.2 6.8 18.2 C4.4 18.2 2.5 16.4 2.5 14 C2.5 11.6 4.4 9.7 6.8 9.7 C7.8 9.7 8.7 9.9 9.5 10.3 C8.4 9.5 7.6 8.2 7.6 6.7 C7.6 4.3 9.5 2.4 12 2.4 Z'
}

export function getPipLayout(rank: Rank): PipPosition[] {
  const layout = PIP_LAYOUTS[rank]
  return layout ? layout.map((pip) => ({ ...pip })) : []
}

export function getSuitColorTone(suit: Suit): SuitColorTone {
  return suit === 'hearts' || suit === 'diamonds' ? 'red' : 'dark'
}

export function getCourtArtKey(rank: Rank, suit: Suit): CourtArtKey | null {
  if (rank !== 'J' && rank !== 'Q' && rank !== 'K') return null
  const tone = getSuitColorTone(suit)
  const prefix = rank.toLowerCase() as 'j' | 'q' | 'k'
  return `${prefix}-${tone}`
}
