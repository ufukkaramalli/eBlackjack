import type { TableTheme } from '@shared/types'

export type ChipEdgePattern =
  | 'classic-bars'
  | 'monte-carlo-notches'
  | 'royal-chevrons'
  | 'obsidian-vault'

export interface ChipVisualTokens {
  bodyLight: string
  bodyMain: string
  bodyDark: string
  edgeSide: string
  spotPrimary: string
  spotSecondary: string
  inlayBg: string
  inlayInner: string
  inlayText: string
  accentRing: string
  metallicRim: string
}

export interface TableChipThemeMeta {
  pattern: ChipEdgePattern
  knurled: boolean
  metalTrimLight: string
  metalTrimDark: string
}

interface RawChipSwatch {
  body: string
  spot: string
  ring: string
  inlay: string
  text: string
  rim: string
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)))
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean
  const num = Number.parseInt(normalized, 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const [r1, g1, b1] = parseHex(hexA)
  const [r2, g2, b2] = parseHex(hexB)
  const r = clampByte(r1 + (r2 - r1) * ratioB)
  const g = clampByte(g1 + (g2 - g1) * ratioB)
  const b = clampByte(b1 + (b2 - b1) * ratioB)
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}

function expandSwatch(s: RawChipSwatch): ChipVisualTokens {
  return {
    bodyLight: mixHex(s.body, '#ffffff', 0.16),
    bodyMain: s.body,
    bodyDark: mixHex(s.body, '#000000', 0.28),
    edgeSide: mixHex(s.body, '#000000', 0.48),
    spotPrimary: s.spot,
    spotSecondary: mixHex(s.spot, s.ring, 0.35),
    inlayBg: s.inlay,
    inlayInner: mixHex(s.inlay, '#ffffff', 0.08),
    inlayText: s.text,
    accentRing: s.ring,
    metallicRim: s.rim
  }
}

export const TABLE_CHIP_THEME_META: Record<TableTheme, TableChipThemeMeta> = {
  emerald: {
    pattern: 'classic-bars',
    knurled: false,
    metalTrimLight: '#ebd08b',
    metalTrimDark: '#9e7c38'
  },
  midnight: {
    pattern: 'monte-carlo-notches',
    knurled: false,
    metalTrimLight: '#eef3f9',
    metalTrimDark: '#7b8798'
  },
  burgundy: {
    pattern: 'royal-chevrons',
    knurled: false,
    metalTrimLight: '#f1d691',
    metalTrimDark: '#a57f37'
  },
  obsidian: {
    pattern: 'obsidian-vault',
    knurled: true,
    metalTrimLight: '#f3dd9e',
    metalTrimDark: '#8c7239'
  }
}

/**
 * Canonical Stitch-calibrated chip swatches across all 9 denominations.
 */
const BASE_CHIP_SWATCHES: Record<number, RawChipSwatch> = {
  1: {
    body: '#ebe6da',
    spot: '#b89b5e',
    ring: '#b89b5e',
    inlay: '#f7f4ec',
    text: '#1c1c1c',
    rim: '#d5cfc0'
  },
  5: {
    body: '#8c1d28',
    spot: '#e6dfd1',
    ring: '#c5a059',
    inlay: '#17171a',
    text: '#f4f0e6',
    rim: '#69141d'
  },
  25: {
    body: '#144d35',
    spot: '#e6dfd1',
    ring: '#c5a059',
    inlay: '#0f1c16',
    text: '#e8e3d5',
    rim: '#0d3826'
  },
  50: {
    body: '#193866',
    spot: '#d9c29c',
    ring: '#c5a059',
    inlay: '#101826',
    text: '#f2eee6',
    rim: '#112647'
  },
  100: {
    body: '#16181d',
    spot: '#d4af37',
    ring: '#d4af37',
    inlay: '#0b0c0f',
    text: '#f2d675',
    rim: '#2a2d36'
  },
  250: {
    body: '#541320',
    spot: '#d9b76c',
    ring: '#cfa85c',
    inlay: '#2b0910',
    text: '#f5dfb0',
    rim: '#3b0c16'
  },
  500: {
    body: '#8c6d32',
    spot: '#1a1815',
    ring: '#e6c985',
    inlay: '#241d10',
    text: '#fae6b4',
    rim: '#6b5222'
  },
  1000: {
    body: '#8c939e',
    spot: '#14161a',
    ring: '#e0e8f2',
    inlay: '#1c2026',
    text: '#f4f7fa',
    rim: '#686e78'
  },
  2500: {
    body: '#0c0e11',
    spot: '#e6c985',
    ring: '#e6c985',
    inlay: '#121317',
    text: '#f5dfb0',
    rim: '#cfa85c'
  }
}

/**
 * Lounge-matched overrides derived from the Stitch eBlackjack chip system.
 */
const LOUNGE_SWATCH_OVERRIDES: Partial<Record<TableTheme, Record<number, RawChipSwatch>>> = {
  midnight: {
    25: {
      body: '#163b5c',
      spot: '#d0d7de',
      ring: '#c4ccd6',
      inlay: '#0e2236',
      text: '#e6edf5',
      rim: '#0f2840'
    },
    50: {
      body: '#3c4654',
      spot: '#e5d3b3',
      ring: '#d4c3a3',
      inlay: '#1e242b',
      text: '#f5ebd8',
      rim: '#2a323d'
    },
    100: {
      body: '#131c29',
      spot: '#bfc7d1',
      ring: '#e0e8f2',
      inlay: '#0a0f17',
      text: '#e0e8f2',
      rim: '#222f42'
    },
    500: {
      body: '#d8dde3',
      spot: '#434c59',
      ring: '#8e9195',
      inlay: '#f2f5f8',
      text: '#181c24',
      rim: '#b5bcc4'
    }
  },
  burgundy: {
    100: {
      body: '#141519',
      spot: '#cfa85c',
      ring: '#cfa85c',
      inlay: '#0b0c0e',
      text: '#f2d68a',
      rim: '#292b33'
    },
    250: {
      body: '#541320',
      spot: '#d9b76c',
      ring: '#cfa85c',
      inlay: '#2b0910',
      text: '#f5dfb0',
      rim: '#3b0c16'
    },
    500: {
      body: '#8c6d32',
      spot: '#1a1815',
      ring: '#e6c985',
      inlay: '#241d10',
      text: '#fae6b4',
      rim: '#6b5222'
    },
    1000: {
      body: '#8c939e',
      spot: '#14161a',
      ring: '#e0e8f2',
      inlay: '#1c2026',
      text: '#f4f7fa',
      rim: '#686e78'
    }
  },
  obsidian: {
    250: {
      body: '#2c313a',
      spot: '#d9c29c',
      ring: '#d9c29c',
      inlay: '#16191f',
      text: '#f0dfc2',
      rim: '#474e5c'
    },
    500: {
      body: '#5c636e',
      spot: '#e6c985',
      ring: '#e6c985',
      inlay: '#1f2329',
      text: '#fae6b4',
      rim: '#7a828f'
    },
    1000: {
      body: '#14161a',
      spot: '#e0e8f2',
      ring: '#c4ccd6',
      inlay: '#0a0b0d',
      text: '#f4f7fa',
      rim: '#333842'
    },
    2500: {
      body: '#0c0e11',
      spot: '#e6c985',
      ring: '#e6c985',
      inlay: '#121317',
      text: '#f5dfb0',
      rim: '#cfa85c'
    }
  }
}

export function getChipVisualTokens(value: number, theme: TableTheme = 'emerald'): ChipVisualTokens {
  const override = LOUNGE_SWATCH_OVERRIDES[theme]?.[value]
  const swatch = override ?? BASE_CHIP_SWATCHES[value] ?? BASE_CHIP_SWATCHES[100]
  return expandSwatch(swatch)
}
