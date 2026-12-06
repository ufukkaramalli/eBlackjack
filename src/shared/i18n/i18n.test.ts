import { describe, expect, it } from 'vitest'
import {
  DICTIONARIES,
  LOCALE_META,
  SUPPORTED_LOCALES,
  isLocale,
  t,
  type Locale,
  type TranslationKey
} from './index'

function extractPlaceholders(text: string): string[] {
  const matches = text.match(/\{(\w+)\}/g) ?? []
  return matches.map((token) => token.slice(1, -1)).sort()
}

describe('i18n dictionaries', () => {
  it('supports tr, en, de, and la locales with complete metadata', () => {
    expect(SUPPORTED_LOCALES).toEqual(['tr', 'en', 'de', 'la'])
    for (const locale of SUPPORTED_LOCALES) {
      expect(LOCALE_META[locale].code).toBe(locale)
      expect(LOCALE_META[locale].nativeName.trim().length).toBeGreaterThan(0)
      expect(LOCALE_META[locale].shortCode).toBe(locale.toUpperCase())
    }
  })

  it('has identical translation keys across all four dictionaries', () => {
    const trKeys = Object.keys(DICTIONARIES.tr).sort()
    for (const locale of SUPPORTED_LOCALES) {
      const keys = Object.keys(DICTIONARIES[locale]).sort()
      expect(keys, `key mismatch for locale ${locale}`).toEqual(trKeys)
    }
  })

  it('has non-empty translations and matching interpolation placeholders across all locales', () => {
    const trKeys = Object.keys(DICTIONARIES.tr) as TranslationKey[]
    for (const key of trKeys) {
      const expectedPlaceholders = extractPlaceholders(DICTIONARIES.tr[key])
      for (const locale of SUPPORTED_LOCALES) {
        const value = DICTIONARIES[locale][key]
        expect(value.trim().length, `empty string for ${locale}.${key}`).toBeGreaterThan(0)
        expect(
          extractPlaceholders(value),
          `placeholder mismatch for ${locale}.${key}`
        ).toEqual(expectedPlaceholders)
      }
    }
  })

  it('interpolates parameters cleanly via t()', () => {
    expect(t('tr', 'app.brandSubtitle', { count: 6 })).toBe('6 Deste')
    expect(t('en', 'app.brandSubtitle', { count: 6 })).toBe('6 Decks')
    expect(t('de', 'app.brandSubtitle', { count: 6 })).toBe('6 Decks')
    expect(t('la', 'app.brandSubtitle', { count: 6 })).toBe('6 Fasces')

    expect(t('en', 'coach.feedback.mistakeDetail', { chosen: 'Hit', recommended: 'Stand' })).toBe(
      'Stand is recommended instead of Hit.'
    )
    expect(t('la', 'table.handNumber', { index: 2 })).toBe('Manus 2')
  })

  it('keeps unknown placeholder tokens intact and validates locales via isLocale()', () => {
    expect(t('en', 'app.brandSubtitle', {})).toBe('{count} Decks')
    expect(isLocale('tr')).toBe(true)
    expect(isLocale('en')).toBe(true)
    expect(isLocale('de')).toBe(true)
    expect(isLocale('la')).toBe(true)
    expect(isLocale('fr')).toBe(false)
    expect(isLocale(null)).toBe(false)
    expect(isLocale(123)).toBe(false)
    expect(t('fr' as Locale, 'action.hit')).toBe('Kart Çek')
  })
})
