<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '@renderer/stores/gameStore'
import { useI18n } from '@renderer/composables/useI18n'
import type { GameSettings, TableTheme } from '@shared/types'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const store = useGameStore()
const { locale, locales, localeMeta, t, setLocale } = useI18n()

const DECK_OPTIONS: GameSettings['deckCount'][] = [1, 4, 6, 8]

const themes = computed<{ id: TableTheme; name: string; swatch: string }[]>(() => [
  { id: 'emerald', name: t('settings.theme.emerald'), swatch: 'bg-[#165239]' },
  { id: 'burgundy', name: t('settings.theme.burgundy'), swatch: 'bg-[#5d1924]' },
  { id: 'midnight', name: t('settings.theme.midnight'), swatch: 'bg-[#17314a]' },
  { id: 'obsidian', name: t('settings.theme.obsidian'), swatch: 'bg-[#161a20]' }
])

const BANKROLL_PRESETS = [500, 1000, 2500, 5000]
</script>

<template>
  <Transition name="fade">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      @click.self="emit('close')"
    >
      <div class="modal-panel max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl p-6 text-white">
        <div class="mb-5 flex items-center justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 class="font-casino text-xl font-bold text-[#f7f2e7]">{{ t('settings.title') }}</h2>
            <p class="text-xs text-white/55">{{ t('settings.subtitle') }}</p>
          </div>
          <button
            id="btn-close-settings"
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/70 transition hover:bg-white/10 hover:text-white cursor-pointer"
            :aria-label="t('settings.close')"
            @click="emit('close')"
          >
            ✕
          </button>
        </div>

        <div class="space-y-5">
          <!-- Language Selector -->
          <div>
            <label class="mb-2 block text-xs font-semibold uppercase tracking-wider text-white/65">
              {{ t('settings.language') }}
            </label>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                v-for="code in locales"
                :key="code"
                :id="`btn-locale-${code}`"
                type="button"
                class="flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer"
                :class="
                  locale === code
                    ? 'border-[#d9b466] bg-[#d9b466]/15 text-[#f7e7ba]'
                    : 'border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.07]'
                "
                @click="setLocale(code)"
              >
                <span>{{ localeMeta[code].nativeName }}</span>
                <span class="text-[10px] opacity-65">{{ localeMeta[code].shortCode }}</span>
              </button>
            </div>
          </div>

          <!-- Table Theme -->
          <div>
            <label class="mb-2 block text-xs font-semibold uppercase tracking-wider text-white/65">
              {{ t('settings.theme') }}
            </label>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                v-for="themeOption in themes"
                :key="themeOption.id"
                :id="`btn-theme-${themeOption.id}`"
                type="button"
                class="flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition cursor-pointer"
                :class="
                  store.settings.theme === themeOption.id
                    ? 'border-[#d9b466] bg-[#d9b466]/15 text-[#f7e7ba]'
                    : 'border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.07]'
                "
                @click="store.updateSettings({ theme: themeOption.id })"
              >
                <span class="h-4 w-4 rounded-full border border-white/30 shrink-0" :class="themeOption.swatch" />
                <span>{{ themeOption.name }}</span>
              </button>
            </div>
          </div>

          <!-- Deck Count -->
          <div>
            <label class="mb-2 block text-xs font-semibold uppercase tracking-wider text-white/65">
              {{ t('settings.deckCount') }}
            </label>
            <div class="grid grid-cols-4 gap-2">
              <button
                v-for="count in DECK_OPTIONS"
                :key="count"
                type="button"
                class="rounded-xl border py-2 text-xs font-semibold transition cursor-pointer"
                :class="
                  store.settings.deckCount === count
                    ? 'border-[#d9b466] bg-[#d9b466]/15 text-[#f7e7ba]'
                    : 'border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.07]'
                "
                @click="store.updateSettings({ deckCount: count })"
              >
                {{ t('settings.deckCountOption', { count }) }}
              </button>
            </div>
          </div>

          <!-- Soft 17 Rule -->
          <div class="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
            <div>
              <div class="text-sm font-medium text-white">{{ t('settings.dealerRule') }}</div>
              <div class="text-xs text-white/55">
                {{
                  store.settings.dealerHitsSoft17
                    ? t('settings.dealerRule.hitSoft17')
                    : t('settings.dealerRule.standSoft17')
                }}
              </div>
            </div>
            <button
              id="btn-toggle-s17"
              type="button"
              class="rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer"
              :class="
                store.settings.dealerHitsSoft17
                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                  : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
              "
              @click="store.updateSettings({ dealerHitsSoft17: !store.settings.dealerHitsSoft17 })"
            >
              {{ store.settings.dealerHitsSoft17 ? 'H17' : 'S17' }}
            </button>
          </div>

          <!-- Speed & Sound -->
          <div class="grid grid-cols-2 gap-3">
            <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div class="mb-2 text-xs font-medium text-white/70">{{ t('settings.animationSpeed') }}</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer"
                  :class="
                    store.settings.animationSpeed === 'normal'
                      ? 'bg-[#d9b466] text-[#171207]'
                      : 'bg-white/5 text-white/70 hover:bg-white/10'
                  "
                  @click="store.updateSettings({ animationSpeed: 'normal' })"
                >
                  {{ t('settings.speed.normal') }}
                </button>
                <button
                  type="button"
                  class="rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer"
                  :class="
                    store.settings.animationSpeed === 'fast'
                      ? 'bg-[#d9b466] text-[#171207]'
                      : 'bg-white/5 text-white/70 hover:bg-white/10'
                  "
                  @click="store.updateSettings({ animationSpeed: 'fast' })"
                >
                  {{ t('settings.speed.fast') }}
                </button>
              </div>
            </div>

            <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div class="mb-2 text-xs font-medium text-white/70">{{ t('settings.sound') }}</div>
              <button
                type="button"
                class="w-full rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer"
                :class="
                  store.settings.soundEnabled
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                    : 'bg-white/5 text-white/60 border border-white/10'
                "
                @click="store.updateSettings({ soundEnabled: !store.settings.soundEnabled })"
              >
                {{ store.settings.soundEnabled ? t('settings.soundOn') : t('settings.soundOff') }}
              </button>
            </div>
          </div>

          <!-- Lounge Ambience Toggle -->
          <div
            class="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 transition"
            :class="{ 'opacity-45': !store.settings.soundEnabled }"
          >
            <div>
              <div class="text-sm font-medium text-white">{{ t('settings.ambience') }}</div>
              <div class="text-xs text-white/55">{{ t('settings.ambienceDesc') }}</div>
            </div>
            <button
              id="btn-setting-ambience"
              type="button"
              :disabled="!store.settings.soundEnabled"
              class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer disabled:cursor-not-allowed"
              :class="
                store.settings.ambienceEnabled && store.settings.soundEnabled
                  ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/10 bg-white/5 text-white/60'
              "
              @click="store.toggleAmbience()"
            >
              {{ store.settings.ambienceEnabled ? t('settings.soundOn') : t('settings.soundOff') }}
            </button>
          </div>

          <!-- AI Tablemates Toggle -->
          <div class="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
            <div>
              <div class="text-sm font-medium text-white">{{ t('settings.tablemates') }}</div>
              <div class="text-xs text-white/55">{{ t('settings.tablematesDesc') }}</div>
            </div>
            <button
              id="btn-setting-ai-seats"
              type="button"
              class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer"
              :class="
                store.settings.aiTablematesEnabled
                  ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/10 bg-white/5 text-white/60'
              "
              @click="store.toggleAiTablemates()"
            >
              {{ store.settings.aiTablematesEnabled ? t('settings.soundOn') : t('settings.soundOff') }}
            </button>
          </div>

          <!-- Strategy & Card Counting Coach -->
          <div>
            <label class="mb-2 block text-xs font-semibold uppercase tracking-wider text-white/65">
              {{ t('settings.coachSection') }}
            </label>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div class="mb-2 text-xs font-medium text-white/75">{{ t('settings.coachEnabled') }}</div>
                <button
                  id="btn-setting-coach"
                  type="button"
                  class="w-full rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer"
                  :class="
                    store.settings.coachEnabled
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                      : 'bg-white/5 text-white/60 border border-white/10'
                  "
                  @click="store.updateSettings({ coachEnabled: !store.settings.coachEnabled })"
                >
                  {{ store.settings.coachEnabled ? t('settings.soundOn') : t('settings.soundOff') }}
                </button>
              </div>

              <div
                class="rounded-xl border border-white/10 bg-white/[0.03] p-3 transition"
                :class="{ 'opacity-45': !store.settings.coachEnabled }"
              >
                <div class="mb-2 text-xs font-medium text-white/75">{{ t('settings.showMoveHints') }}</div>
                <button
                  id="btn-setting-hints"
                  type="button"
                  :disabled="!store.settings.coachEnabled"
                  class="w-full rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer disabled:cursor-not-allowed"
                  :class="
                    store.settings.showMoveHints && store.settings.coachEnabled
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                      : 'bg-white/5 text-white/60 border border-white/10'
                  "
                  @click="store.updateSettings({ showMoveHints: !store.settings.showMoveHints })"
                >
                  {{ store.settings.showMoveHints ? t('settings.soundOn') : t('settings.soundOff') }}
                </button>
              </div>

              <div
                class="rounded-xl border border-white/10 bg-white/[0.03] p-3 transition"
                :class="{ 'opacity-45': !store.settings.coachEnabled }"
              >
                <div class="mb-2 text-xs font-medium text-white/75">{{ t('settings.countingEnabled') }}</div>
                <button
                  id="btn-setting-counting"
                  type="button"
                  :disabled="!store.settings.coachEnabled"
                  class="w-full rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer disabled:cursor-not-allowed"
                  :class="
                    store.settings.cardCountingEnabled && store.settings.coachEnabled
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                      : 'bg-white/5 text-white/60 border border-white/10'
                  "
                  @click="
                    store.updateSettings({ cardCountingEnabled: !store.settings.cardCountingEnabled })
                  "
                >
                  {{ store.settings.cardCountingEnabled ? t('settings.soundOn') : t('settings.soundOff') }}
                </button>
              </div>
            </div>
          </div>

          <!-- Starting Bankroll & Refill -->
          <div>
            <div class="mb-2 flex items-center justify-between">
              <label class="text-xs font-semibold uppercase tracking-wider text-white/65">
                {{ t('settings.startingBankroll') }}
              </label>
              <button
                id="btn-refill-now"
                type="button"
                class="text-xs font-medium text-[#f0d28c] hover:underline cursor-pointer"
                @click="store.refillBankroll()"
              >
                {{ t('settings.refillNow') }}
              </button>
            </div>
            <div class="grid grid-cols-4 gap-2">
              <button
                v-for="amount in BANKROLL_PRESETS"
                :key="amount"
                type="button"
                class="tabular-nums rounded-xl border py-2 text-xs font-semibold transition cursor-pointer"
                :class="
                  store.settings.startingBankroll === amount
                    ? 'border-[#d9b466] bg-[#d9b466]/15 text-[#f7e7ba]'
                    : 'border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.07]'
                "
                @click="store.updateSettings({ startingBankroll: amount })"
              >
                ${{ amount.toLocaleString('en-US') }}
              </button>
            </div>
          </div>
          <!-- App Version & Update Check -->
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
            <div class="min-w-0 flex-1">
              <div class="text-sm font-medium text-white">
                {{ t('settings.versionLabel') }}
                <span v-if="store.appVersion" class="ml-1.5 tabular-nums text-xs font-semibold text-slate-300">
                  v{{ store.appVersion }}
                </span>
              </div>
              <div class="text-xs text-white/55">
                <template v-if="store.updateChecking">
                  {{ t('settings.checkingUpdates') }}
                </template>
                <template v-else-if="store.isUpdateDownloading">
                  <div class="mt-1 flex items-center gap-2.5">
                    <span class="tabular-nums text-emerald-300 font-medium">
                      {{
                        t('update.downloading', {
                          version: store.updateState?.latestVersion ?? '',
                          progress: store.updateState?.downloadPercent ?? 0
                        })
                      }}
                    </span>
                    <div
                      class="h-1.5 w-24 overflow-hidden rounded-full bg-white/15"
                      role="progressbar"
                      aria-valuemin="0"
                      aria-valuemax="100"
                      :aria-valuenow="store.updateState?.downloadPercent ?? 0"
                    >
                      <div
                        class="h-full rounded-full bg-emerald-400 transition-all duration-200"
                        :style="{ width: `${store.updateState?.downloadPercent ?? 0}%` }"
                      />
                    </div>
                  </div>
                </template>
                <template v-else-if="store.isUpdateDownloaded">
                  <span class="text-emerald-300 font-medium">
                    {{ t('update.ready', { version: store.updateState?.latestVersion ?? '' }) }}
                  </span>
                </template>
                <template v-else-if="store.hasUpdateDownloadError">
                  <span class="text-amber-300 font-medium">
                    {{ t('update.downloadFailed') }}
                  </span>
                </template>
                <template v-else-if="store.hasAvailableUpdate">
                  <span class="text-emerald-300 font-medium">
                    {{ t('update.available', { version: store.updateState?.latestVersion ?? '' }) }}
                  </span>
                </template>
                <template v-else-if="store.updateState?.status === 'up-to-date'">
                  {{ t('update.upToDate') }}
                </template>
                <template v-else-if="store.updateState?.status === 'error'">
                  {{ t('update.error', { message: '' }) }}
                </template>
                <template v-else>
                  {{ t('update.releaseSource') }}
                </template>
              </div>
            </div>

            <div class="flex shrink-0 flex-wrap items-center gap-2">
              <button
                v-if="store.isUpdateDownloaded"
                id="btn-settings-install-update"
                type="button"
                class="rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30 cursor-pointer"
                @click="store.installUpdateNow()"
              >
                {{ t('settings.installUpdate') }}
              </button>
              <template v-else-if="store.hasUpdateDownloadError">
                <button
                  id="btn-settings-retry-update"
                  type="button"
                  class="rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30 cursor-pointer"
                  @click="store.startUpdateDownload()"
                >
                  {{ t('update.retry') }}
                </button>
                <button
                  id="btn-settings-fallback-download"
                  type="button"
                  class="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white/80 transition hover:bg-white/15 hover:text-white cursor-pointer"
                  @click="store.openUpdateDownload()"
                >
                  {{ t('update.downloadInBrowser') }}
                </button>
              </template>
              <template v-else-if="store.hasAvailableUpdate">
                <button
                  v-if="store.canAutoUpdate"
                  id="btn-settings-download-update"
                  type="button"
                  class="rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30 cursor-pointer"
                  @click="store.startUpdateDownload()"
                >
                  {{ t('update.updateNow') }}
                </button>
                <button
                  v-else
                  id="btn-settings-download-update"
                  type="button"
                  class="rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30 cursor-pointer"
                  @click="store.openUpdateDownload()"
                >
                  {{ t('settings.downloadUpdate') }}
                </button>
              </template>
              <button
                id="btn-check-updates"
                type="button"
                :disabled="store.updateChecking || store.isUpdateDownloading"
                class="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white/85 transition hover:bg-white/15 hover:text-white disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                @click="store.checkForUpdates({ resetDismiss: true })"
              >
                {{ store.updateChecking ? t('settings.checkingShort') : t('settings.checkShort') }}
              </button>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="mt-6 flex items-center justify-between border-t border-white/10 pt-3.5">
          <button
            id="btn-reset-all"
            type="button"
            class="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20 cursor-pointer"
            @click="store.resetAll()"
          >
            {{ t('settings.resetAll') }}
          </button>

          <button
            type="button"
            class="rounded-lg bg-white/10 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 cursor-pointer"
            @click="emit('close')"
          >
            {{ t('settings.ok') }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
