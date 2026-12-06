import { computed } from 'vue'
import {
  LOCALE_META,
  SUPPORTED_LOCALES,
  t as translate,
  type Locale,
  type TranslationKey
} from '@shared/i18n'
import { useGameStore } from '../stores/gameStore'

export function useI18n() {
  const store = useGameStore()
  const locale = computed<Locale>(() => store.settings.locale)

  function t(key: TranslationKey, params?: Record<string, string | number>): string {
    return translate(locale.value, key, params)
  }

  function setLocale(next: Locale): void {
    store.updateSettings({ locale: next })
  }

  return {
    locale,
    locales: SUPPORTED_LOCALES,
    localeMeta: LOCALE_META,
    t,
    setLocale
  }
}
