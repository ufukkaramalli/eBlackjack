export type Locale = 'tr' | 'en' | 'de' | 'la'

export const SUPPORTED_LOCALES: readonly Locale[] = ['tr', 'en', 'de', 'la'] as const

export interface LocaleMeta {
  code: Locale
  shortCode: string
  nativeName: string
  englishName: string
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  tr: {
    code: 'tr',
    shortCode: 'TR',
    nativeName: 'Türkçe',
    englishName: 'Turkish'
  },
  en: {
    code: 'en',
    shortCode: 'EN',
    nativeName: 'English',
    englishName: 'English'
  },
  de: {
    code: 'de',
    shortCode: 'DE',
    nativeName: 'Deutsch',
    englishName: 'German'
  },
  la: {
    code: 'la',
    shortCode: 'LA',
    nativeName: 'Latina',
    englishName: 'Latin'
  }
}
