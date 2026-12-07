<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { BADGE_DEFINITIONS, getBadgeProgress } from '@shared/engine/challenges'
import {
  getLoungeUnlockProgress,
  LOUNGE_ORDER,
  LOUNGES
} from '@shared/engine/lounges'
import { getLoungeAiProfiles } from '@shared/engine/tablemates'
import type { Locale } from '@shared/i18n'
import type { TableTheme } from '@shared/types'
import { useGameStore } from '@renderer/stores/gameStore'
import { useI18n } from '@renderer/composables/useI18n'
import MultiplayerEntryModal from '@renderer/components/MultiplayerEntryModal.vue'
import logoMark from '@renderer/assets/logo-mark.png'

const emit = defineEmits<{
  openStats: []
  openSettings: []
}>()

const store = useGameStore()
const { locale, locales, localeMeta, t, setLocale } = useI18n()

const activeTab = ref<'lounges' | 'badges'>('lounges')
const mpModalOpen = ref(false)
const localeMenuOpen = ref(false)
const localeMenuRef = ref<HTMLElement | null>(null)

const isBankrupt = computed(
  () => store.round.bankroll < store.activeLounge.minBet && store.round.stagedBet === 0
)

const THEME_SWATCH: Record<TableTheme, string> = {
  emerald: 'bg-[#165239]',
  midnight: 'bg-[#17314a]',
  burgundy: 'bg-[#5d1924]',
  obsidian: 'bg-[#161a20]'
}

function handleOutsideClick(event: MouseEvent): void {
  if (!localeMenuOpen.value) return
  if (localeMenuRef.value && !localeMenuRef.value.contains(event.target as Node)) {
    localeMenuOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleOutsideClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleOutsideClick)
})

function selectLocale(next: Locale): void {
  setLocale(next)
  localeMenuOpen.value = false
}

function toggleSound(): void {
  store.updateSettings({ soundEnabled: !store.settings.soundEnabled })
}
</script>

<template>
  <div class="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
    <!-- Lobby Header Bar -->
    <header class="table-panel relative z-20 flex shrink-0 items-center justify-between gap-4 border-x-0 border-t-0 px-5 py-3">
      <div class="flex items-center gap-2.5">
        <div class="brand-chrome-badge flex h-9 w-9 items-center justify-center rounded-lg p-1">
          <img
            :src="logoMark"
            alt="eBlackjack e21 Logo"
            draggable="false"
            class="h-full w-full object-contain"
          />
        </div>
        <div>
          <h1 class="brand-wordmark text-[17px] font-bold leading-tight">
            <span class="font-medium">e</span>Blackjack
          </h1>
          <p class="text-[11px] text-white/50 leading-tight">{{ t('lounge.modalTitle') }}</p>
        </div>
      </div>

      <div class="flex items-center gap-2.5 sm:gap-3">
        <!-- Bankroll Pill -->
        <div class="flex items-center gap-2.5 rounded-xl border border-[#d9b466]/35 bg-black/35 px-3.5 py-1.5">
          <span class="text-[11px] uppercase tracking-wider text-[#d9b466]/80">{{ t('topbar.bankroll') }}</span>
          <span class="tabular-nums text-base font-bold text-[#f7e7ba]">
            ${{ store.round.bankroll.toLocaleString('en-US') }}
          </span>
          <button
            v-if="isBankrupt"
            id="btn-lobby-refill"
            type="button"
            class="ml-1 rounded-md bg-[#d9b466] px-2 py-0.5 text-xs font-bold text-[#171207] transition hover:bg-[#f0d28c] cursor-pointer"
            @click="store.refillBankroll()"
          >
            {{ t('topbar.refill') }}
          </button>
        </div>

        <!-- Compact Language Switcher -->
        <div ref="localeMenuRef" class="relative">
          <button
            id="btn-lobby-locale"
            type="button"
            class="flex h-9 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-xs font-semibold text-white/85 transition hover:border-[#d9b466]/40 hover:bg-white/[0.08] hover:text-white cursor-pointer"
            :title="t('topbar.languageAria')"
            :aria-label="t('topbar.languageAria')"
            :aria-expanded="localeMenuOpen"
            @click.stop="localeMenuOpen = !localeMenuOpen"
          >
            <span>{{ localeMeta[locale].shortCode }}</span>
            <svg
              class="h-3 w-3 opacity-60 transition-transform"
              :class="{ 'rotate-180': localeMenuOpen }"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fill-rule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clip-rule="evenodd"
              />
            </svg>
          </button>

          <div
            v-if="localeMenuOpen"
            class="table-panel absolute right-0 top-11 z-40 w-36 overflow-hidden rounded-xl border border-white/15 bg-[#0a0c0f]/95 p-1 shadow-xl backdrop-blur-md"
          >
            <button
              v-for="code in locales"
              :key="code"
              type="button"
              class="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition cursor-pointer"
              :class="
                locale === code
                  ? 'bg-[#d9b466]/20 font-semibold text-[#f3d796]'
                  : 'text-white/80 hover:bg-white/[0.08] hover:text-white'
              "
              @click="selectLocale(code)"
            >
              <span>{{ localeMeta[code].nativeName }}</span>
              <span class="text-[10px] opacity-65">{{ localeMeta[code].shortCode }}</span>
            </button>
          </div>
        </div>

        <!-- Sound Toggle -->
        <button
          id="btn-lobby-sound"
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/80 transition hover:border-[#d9b466]/40 hover:bg-white/[0.08] hover:text-white cursor-pointer"
          :title="store.settings.soundEnabled ? t('topbar.mute') : t('topbar.unmute')"
          :aria-label="store.settings.soundEnabled ? t('topbar.mute') : t('topbar.unmute')"
          @click="toggleSound"
        >
          <svg
            v-if="store.settings.soundEnabled"
            class="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
          <svg
            v-else
            class="h-4 w-4 opacity-55"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
        </button>

        <button
          id="btn-lobby-stats"
          type="button"
          class="flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-white/85 transition hover:border-[#d9b466]/40 hover:bg-white/[0.08] hover:text-white cursor-pointer"
          @click="emit('openStats')"
        >
          <span>{{ t('topbar.stats') }}</span>
        </button>

        <button
          id="btn-lobby-settings"
          type="button"
          class="flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-white/85 transition hover:border-[#d9b466]/40 hover:bg-white/[0.08] hover:text-white cursor-pointer"
          @click="emit('openSettings')"
        >
          <span>{{ t('topbar.settings') }}</span>
        </button>
      </div>
    </header>

    <!-- Scrollable Lounge Selection Stage -->
    <main class="relative z-10 flex-1 overflow-y-auto px-5 py-6 sm:py-8">
      <img
        :src="logoMark"
        alt=""
        aria-hidden="true"
        draggable="false"
        class="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[320px] w-[320px] select-none object-contain opacity-[0.05] mix-blend-screen"
      />

      <div class="relative z-10 mx-auto max-w-4xl">
        <!-- Hero & Tabs -->
        <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 class="font-casino text-2xl sm:text-3xl font-bold text-[#f7f2e7]">
              {{ t('lobby.welcomeTitle') }}
            </h2>
            <p class="mt-1 text-xs sm:text-sm text-white/65">
              {{ t('lobby.welcomeSubtitle') }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button
              id="btn-lobby-multiplayer"
              type="button"
              class="flex items-center gap-2 rounded-xl border border-[#d9b466]/70 bg-gradient-to-b from-[#e7c578]/25 to-[#b88c38]/20 px-3.5 py-2 text-xs font-bold text-[#f7e7ba] shadow-md transition hover:border-[#d9b466] hover:brightness-110 active:scale-[0.99] cursor-pointer"
              @click="mpModalOpen = true"
            >
              <span>{{ t('mp.lobbyButton') }}</span>
              <span class="rounded-full border border-[#d9b466]/60 bg-[#d9b466]/25 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-[#f7e7ba]">
                {{ t('mp.lobbyBadge') }}
              </span>
            </button>

            <button
              id="lobby-tab-lounges"
              type="button"
              class="rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
              :class="
                activeTab === 'lounges'
                  ? 'border-[#d9b466] bg-[#d9b466]/20 text-[#f7e7ba]'
                  : 'border-white/12 bg-black/30 text-white/70 hover:bg-white/[0.08]'
              "
              @click="activeTab = 'lounges'"
            >
              {{ t('lounge.tabLounges') }} ({{ store.unlockedLounges.length }}/{{ LOUNGE_ORDER.length }})
            </button>

            <button
              id="lobby-tab-badges"
              type="button"
              class="rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
              :class="
                activeTab === 'badges'
                  ? 'border-[#d9b466] bg-[#d9b466]/20 text-[#f7e7ba]'
                  : 'border-white/12 bg-black/30 text-white/70 hover:bg-white/[0.08]'
              "
              @click="activeTab = 'badges'"
            >
              {{ t('lounge.tabBadges') }} ({{ store.stats.unlockedBadges.length }}/{{ BADGE_DEFINITIONS.length }})
            </button>
          </div>
        </div>

        <!-- Lounges 2x2 Grid -->
        <div v-if="activeTab === 'lounges'" class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div
            v-for="id in LOUNGE_ORDER"
            :key="id"
            class="modal-panel flex flex-col justify-between rounded-2xl p-5 transition"
            :class="
              store.unlockedLounges.includes(id)
                ? 'border-[#d9b466]/35 hover:border-[#d9b466]/70'
                : 'opacity-75'
            "
          >
            <div>
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-3">
                  <span
                    class="h-6 w-6 rounded-full border border-white/35 shrink-0 shadow"
                    :class="THEME_SWATCH[LOUNGES[id].recommendedTheme]"
                  />
                  <div>
                    <h3 class="text-base font-bold text-[#f7f2e7]">{{ t(LOUNGES[id].nameKey) }}</h3>
                    <p class="text-xs text-white/60">{{ t(LOUNGES[id].taglineKey) }}</p>
                  </div>
                </div>

                <span
                  v-if="store.settings.loungeId === id && store.unlockedLounges.includes(id)"
                  class="rounded-full border border-[#d9b466]/50 bg-[#d9b466]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#f3d796]"
                >
                  {{ t('lounge.activeBadge') }}
                </span>
                <span
                  v-else-if="!store.unlockedLounges.includes(id)"
                  class="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 text-[10px] font-semibold text-white/60"
                >
                  {{ t('lounge.lockedBadge') }}
                </span>
              </div>

              <div class="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-xs">
                <div>
                  <div class="text-[10px] uppercase tracking-wider text-white/45">{{ t('bet.currentBet') }}</div>
                  <div class="tabular-nums font-semibold text-[#f0d28c]">
                    ${{ LOUNGES[id].minBet }} – ${{ LOUNGES[id].maxBet.toLocaleString('en-US') }}
                  </div>
                </div>
                <div>
                  <div class="text-[10px] uppercase tracking-wider text-white/45">{{ t('topbar.shoe') }}</div>
                  <div class="font-semibold text-white/85">
                    {{ LOUNGES[id].defaultDeckCount }}D ·
                    {{ LOUNGES[id].defaultDealerHitsSoft17 ? 'H17' : 'S17' }}
                  </div>
                </div>
              </div>

              <!-- Seated AI Tablemates & Coach Availability -->
              <div class="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/65">
                <div class="flex items-center gap-1.5">
                  <span>{{ t('lobby.tablematesLabel') }}</span>
                  <span
                    v-for="mate in getLoungeAiProfiles(id)"
                    :key="mate.id"
                    class="rounded-full border border-white/15 bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-white/85"
                  >
                    {{ mate.name }}
                  </span>
                </div>
                <span
                  :id="`lounge-coach-badge-${id}`"
                  class="rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                  :class="
                    LOUNGES[id].coachAllowed
                      ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                      : 'border-white/15 bg-white/[0.04] text-white/55'
                  "
                >
                  {{ LOUNGES[id].coachAllowed ? t('lounge.coachBadgeOn') : t('lounge.coachBadgeOff') }}
                </span>
              </div>
            </div>

            <div class="mt-4 pt-3.5 border-t border-white/10">
              <button
                v-if="store.unlockedLounges.includes(id)"
                :id="`btn-enter-lounge-${id}`"
                type="button"
                class="w-full rounded-xl bg-gradient-to-b from-[#e7c578] to-[#b88c38] py-2.5 text-xs font-bold tracking-wide text-[#1a1306] shadow-lg transition hover:brightness-110 active:scale-[0.99] cursor-pointer"
                @click="store.enterLounge(id)"
              >
                {{ t('lobby.sitDown') }} →
              </button>
              <template v-else>
                <div class="mb-1.5 text-[11px] text-amber-200/80">
                  {{
                    t('lounge.unlockCondition', {
                      bankroll: LOUNGES[id].unlockBankroll.toLocaleString('en-US'),
                      hands: LOUNGES[id].unlockHands
                    })
                  }}
                </div>
                <div class="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    class="h-full rounded-full bg-[#d9b466] transition-all duration-300"
                    :style="{
                      width: `${getLoungeUnlockProgress(id, store.round.bankroll, store.stats)}%`
                    }"
                  />
                </div>
              </template>
            </div>
          </div>
        </div>

        <!-- Badges Grid -->
        <div v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            v-for="badge in BADGE_DEFINITIONS"
            :key="badge.id"
            class="modal-panel flex items-start gap-3 rounded-2xl p-4 transition"
            :class="
              store.stats.unlockedBadges.includes(badge.id)
                ? 'border-[#d9b466]/55'
                : 'opacity-70'
            "
          >
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-lg"
              :class="
                store.stats.unlockedBadges.includes(badge.id)
                  ? 'border-[#d9b466]/60 bg-[#d9b466]/20 text-[#f7e7ba]'
                  : 'border-white/10 bg-black/30 text-white/40'
              "
            >
              {{ badge.icon }}
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <h4 class="truncate text-xs font-bold text-white">{{ t(badge.titleKey) }}</h4>
                <span
                  v-if="store.stats.unlockedBadges.includes(badge.id)"
                  class="text-[11px] font-bold text-emerald-300"
                >
                  ✓
                </span>
              </div>
              <p class="mt-0.5 text-[11px] leading-snug text-white/60">{{ t(badge.descKey) }}</p>

              <div
                v-if="!store.stats.unlockedBadges.includes(badge.id)"
                class="mt-2 flex items-center gap-2"
              >
                <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    class="h-full rounded-full bg-[#d9b466]/80 transition-all duration-300"
                    :style="{
                      width: `${getBadgeProgress(badge, store.stats, store.round.bankroll).percent}%`
                    }"
                  />
                </div>
                <span class="tabular-nums text-[10px] text-white/50">
                  {{ getBadgeProgress(badge, store.stats, store.round.bankroll).current }}/{{
                    badge.target
                  }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <MultiplayerEntryModal
      :open="mpModalOpen"
      @close="mpModalOpen = false"
    />
  </div>
</template>
