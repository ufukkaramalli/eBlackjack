import { describe, expect, it } from 'vitest'
import type { Rank, Suit } from '@shared/types'
import {
  SUIT_SVG_PATHS,
  getCourtArtKey,
  getPipLayout,
  getSuitColorTone
} from './cardLayout'

const NUMBER_RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10']
const NON_PIP_RANKS: Rank[] = ['A', 'J', 'Q', 'K']
const ALL_SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs']

describe('cardLayout', () => {
  it('returns the exact number of pips for number cards 2..10 and empty arrays for A/J/Q/K', () => {
    for (const rank of NUMBER_RANKS) {
      expect(getPipLayout(rank), `rank ${rank} pip count`).toHaveLength(Number(rank))
    }
    for (const rank of NON_PIP_RANKS) {
      expect(getPipLayout(rank), `rank ${rank} has no number pips`).toEqual([])
    }
  })

  it('keeps all pip coordinates inside the safe inner frame away from corner indices', () => {
    for (const rank of NUMBER_RANKS) {
      for (const pip of getPipLayout(rank)) {
        expect(pip.x, `${rank} pip.x`).toBeGreaterThanOrEqual(22)
        expect(pip.x, `${rank} pip.x`).toBeLessThanOrEqual(78)
        expect(pip.y, `${rank} pip.y`).toBeGreaterThanOrEqual(14)
        expect(pip.y, `${rank} pip.y`).toBeLessThanOrEqual(86)
      }
    }
  })

  it('inverts lower-half pips, keeps upper-half upright, and preserves horizontal symmetry', () => {
    for (const rank of NUMBER_RANKS) {
      const pips = getPipLayout(rank)
      for (const pip of pips) {
        if (pip.y > 55) {
          expect(pip.inverted, `${rank} lower pip (${pip.x},${pip.y}) inverted`).toBe(true)
        }
        if (pip.y < 45) {
          expect(pip.inverted, `${rank} upper pip (${pip.x},${pip.y}) upright`).toBe(false)
        }
        const mirror = pips.find((other) => other.x === 100 - pip.x && other.y === pip.y)
        expect(mirror, `${rank} horizontal mirror for (${pip.x},${pip.y})`).toBeDefined()
      }
    }
  })

  it('classifies spades/clubs as dark and hearts/diamonds as red', () => {
    expect(getSuitColorTone('spades')).toBe('dark')
    expect(getSuitColorTone('clubs')).toBe('dark')
    expect(getSuitColorTone('hearts')).toBe('red')
    expect(getSuitColorTone('diamonds')).toBe('red')
  })

  it('maps all 12 court cards to the 6 court artwork keys and returns null for A and 2..10', () => {
    expect(getCourtArtKey('J', 'spades')).toBe('j-dark')
    expect(getCourtArtKey('J', 'clubs')).toBe('j-dark')
    expect(getCourtArtKey('J', 'hearts')).toBe('j-red')
    expect(getCourtArtKey('J', 'diamonds')).toBe('j-red')

    expect(getCourtArtKey('Q', 'spades')).toBe('q-dark')
    expect(getCourtArtKey('Q', 'clubs')).toBe('q-dark')
    expect(getCourtArtKey('Q', 'hearts')).toBe('q-red')
    expect(getCourtArtKey('Q', 'diamonds')).toBe('q-red')

    expect(getCourtArtKey('K', 'spades')).toBe('k-dark')
    expect(getCourtArtKey('K', 'clubs')).toBe('k-dark')
    expect(getCourtArtKey('K', 'hearts')).toBe('k-red')
    expect(getCourtArtKey('K', 'diamonds')).toBe('k-red')

    for (const rank of ['A', ...NUMBER_RANKS] as Rank[]) {
      for (const suit of ALL_SUITS) {
        expect(getCourtArtKey(rank, suit), `${rank} of ${suit}`).toBeNull()
      }
    }
  })

  it('provides non-empty geometric SVG paths for all 4 suits', () => {
    for (const suit of ALL_SUITS) {
      expect(typeof SUIT_SVG_PATHS[suit]).toBe('string')
      expect(SUIT_SVG_PATHS[suit].trim().length).toBeGreaterThan(10)
    }
  })
})
