import { tr, type TranslationDict, type TranslationKey } from './tr'
import { en } from './en'
import { de } from './de'
import { la } from './la'
import { LOCALE_META, SUPPORTED_LOCALES, type Locale } from './types'

export { LOCALE_META, SUPPORTED_LOCALES }
export type { Locale, LocaleMeta } from './types'
export type { TranslationDict, TranslationKey } from './tr'

export const DICTIONARIES: Record<Locale, TranslationDict> = {
  tr,
  en,
  de,
  la
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && SUPPORTED_LOCALES.includes(value as Locale)
}

export function t(
  locale: Locale,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const dict = DICTIONARIES[locale] ?? DICTIONARIES.tr
  const template = dict[key] ?? DICTIONARIES.tr[key] ?? key
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (_match, token: string) =>
    token in params ? String(params[token]) : `{${token}}`
  )
}
