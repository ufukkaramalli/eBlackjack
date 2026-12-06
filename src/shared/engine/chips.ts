export const CANONICAL_CHIP_DENOMS = [2500, 1000, 500, 250, 100, 50, 25, 5, 1] as const

export type CanonicalChipDenom = (typeof CANONICAL_CHIP_DENOMS)[number]

/**
 * Format a chip denomination concisely so 4-digit values fit cleanly inside a chip disc.
 */
export function formatChipLabel(value: number): string {
  if (value >= 1000) {
    const thousands = value / 1000
    const compact = Number.isInteger(thousands)
      ? String(thousands)
      : String(Number(thousands.toFixed(1)))
    return `$${compact}K`
  }
  return `$${value}`
}

/**
 * Returns active table denominations sorted descending, plus smaller canonical change
 * chips for 3:2 blackjack payouts and insurance bets while avoiding larger out-of-lounge chips.
 */
export function getEffectiveChipDenoms(loungeChips?: readonly number[]): number[] {
  if (!loungeChips || loungeChips.length === 0) {
    return [...CANONICAL_CHIP_DENOMS]
  }

  const valid = loungeChips.filter((c) => Number.isFinite(c) && c > 0)
  if (valid.length === 0) {
    return [...CANONICAL_CHIP_DENOMS]
  }

  const minLoungeChip = Math.min(...valid)
  const set = new Set<number>(valid)
  for (const denom of CANONICAL_CHIP_DENOMS) {
    if (denom < minLoungeChip) {
      set.add(denom)
    }
  }

  return Array.from(set).sort((a, b) => b - a)
}

/**
 * Greedily decomposes a chip stack amount into table-appropriate denominations ordered bottom-to-top.
 */
export function decomposeChipStack(
  amount: number,
  loungeChips?: readonly number[],
  maxChips = 12
): number[] {
  if (!Number.isFinite(amount) || amount <= 0 || maxChips <= 0) {
    return []
  }

  let remaining = Math.floor(amount)
  if (remaining <= 0) {
    return []
  }

  const denoms = getEffectiveChipDenoms(loungeChips)
  const result: number[] = []

  for (const denom of denoms) {
    while (remaining >= denom && result.length < maxChips) {
      result.push(denom)
      remaining -= denom
    }
  }

  return result
}

/**
 * Splits a vertical stack into balanced columns once it exceeds maxPerColumn chips.
 */
export function splitChipColumns<T>(chips: readonly T[], maxPerColumn = 6): T[][] {
  if (chips.length === 0) {
    return []
  }
  if (chips.length <= maxPerColumn) {
    return [[...chips]]
  }
  const mid = Math.ceil(chips.length / 2)
  return [chips.slice(0, mid), chips.slice(mid)]
}
