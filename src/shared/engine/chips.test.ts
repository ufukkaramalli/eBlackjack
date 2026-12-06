import { describe, expect, it } from 'vitest'
import { LOUNGES, LOUNGE_ORDER } from './lounges'
import {
  CANONICAL_CHIP_DENOMS,
  decomposeChipStack,
  formatChipLabel,
  getEffectiveChipDenoms,
  splitChipColumns
} from './chips'

describe('chip denomination engine', () => {
  it('formats all canonical denominations concisely', () => {
    expect(CANONICAL_CHIP_DENOMS.map(formatChipLabel)).toEqual([
      '$2.5K',
      '$1K',
      '$500',
      '$250',
      '$100',
      '$50',
      '$25',
      '$5',
      '$1'
    ])
  })

  it('decomposes every chip in every lounge into a single matching chip', () => {
    for (const id of LOUNGE_ORDER) {
      const lounge = LOUNGES[id]
      for (const chip of lounge.chips) {
        expect(
          decomposeChipStack(chip, lounge.chips),
          `${id} $${chip} should render as 1x $${chip}`
        ).toEqual([chip])
      }
    }
  })

  it('decomposes VIP Private Room bets, payouts, and insurance accurately', () => {
    const vipChips = LOUNGES['vip-privet'].chips // [250, 500, 1000, 2500]
    expect(decomposeChipStack(250, vipChips)).toEqual([250])
    expect(decomposeChipStack(500, vipChips)).toEqual([500])
    expect(decomposeChipStack(1000, vipChips)).toEqual([1000])
    expect(decomposeChipStack(2500, vipChips)).toEqual([2500])
    expect(decomposeChipStack(750, vipChips)).toEqual([500, 250])
    expect(decomposeChipStack(375, vipChips)).toEqual([250, 100, 25])
    expect(decomposeChipStack(125, vipChips)).toEqual([100, 25])
    expect(decomposeChipStack(25000, vipChips)).toEqual(Array(10).fill(2500))
  })

  it('uses Classic Lounge chips without introducing out-of-lounge denominations', () => {
    const classicChips = LOUNGES.lounge.chips // [5, 25, 50, 100]
    expect(getEffectiveChipDenoms(classicChips)).toEqual([100, 50, 25, 5, 1])
    expect(decomposeChipStack(50, classicChips)).toEqual([50])
    expect(decomposeChipStack(250, classicChips)).toEqual([100, 100, 50])
  })

  it('uses full canonical denominations when no lounge chips are provided', () => {
    expect(getEffectiveChipDenoms()).toEqual([...CANONICAL_CHIP_DENOMS])
    for (const denom of CANONICAL_CHIP_DENOMS) {
      expect(decomposeChipStack(denom)).toEqual([denom])
    }
  })

  it('respects maxChips cap, non-positive amounts, and column splitting', () => {
    expect(decomposeChipStack(0, LOUNGES.lounge.chips)).toEqual([])
    expect(decomposeChipStack(-50, LOUNGES.lounge.chips)).toEqual([])
    expect(decomposeChipStack(Number.NaN)).toEqual([])
    expect(decomposeChipStack(1000, [100], 5)).toEqual([100, 100, 100, 100, 100])

    expect(splitChipColumns([])).toEqual([])
    expect(splitChipColumns([100, 50, 25])).toEqual([[100, 50, 25]])
    expect(splitChipColumns([1, 2, 3, 4, 5, 6, 7])).toEqual([
      [1, 2, 3, 4],
      [5, 6, 7]
    ])
  })
})
