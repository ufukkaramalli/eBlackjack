<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useGameStore } from '@renderer/stores/gameStore'
import { useI18n } from '@renderer/composables/useI18n'
import type { Locale } from '@shared/i18n'
import logoMark from '@renderer/assets/logo-mark.png'

const emit = defineEmits<{
  openStats: []
  openSettings: []
}>()

const store = useGameStore()
const { locale, locales, localeMeta, t, setLocale } = useI18n()
const localeMenuOpen = ref(false)
const localeMenuRef = ref<HTMLElement | null>(null)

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

const isBankrupt = computed(
  () =>
    (store.round.phase === 'betting' || store.round.phase === 'round-over') &&
    store.round.bankroll < store.activeLounge.minBet &&
    store.round.stagedBet === 0
)

function toggleSound(): void {
  store.updateSettings({ soundEnabled: !store.settings.soundEnabled })
}
</script>

<template>
  <header
    class="table-panel relative z-20 flex items-center justify-between gap-4 border-x-0 border-t-0 px-5 py-3"
  >
    <!-- Left: Brand & Shoe indicator -->
    <div class="flex items-center gap-5">
      <div class="flex items-center gap-2.5">
        <div
          class="brand-chrome-badge flex h-9 w-9 items-center justify-center rounded-lg p-1"
        >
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
          <p class="text-[11px] text-white/50 leading-tight">
            {{ t('app.brandSubtitle', { count: store.settings.deckCount }) }} ·
            {{ store.settings.dealerHitsSoft17 ? 'H17' : 'S17' }}
          </p>
        </div>
      </div>

      <!-- Shoe remaining meter -->
      <div class="hidden sm:flex items-center gap-2.5 rounded-lg bg-black/25 px-3 py-1.5 border border-white/10">
        <span class="text-[11px] uppercase tracking-wider text-white/55">{{ t('topbar.shoe') }}</span>
        <div class="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
          <div
            class="h-full rounded-full bg-[#d9b466] transition-all duration-300"
            :style="{ width: `${store.shoePercent}%` }"
          />
        </div>
        <span class="tabular-nums text-xs text-white/75">
          {{ store.round.shoe.length }}
        </span>
      </div>

      <!-- Active VIP Lounge & Leave Table Button -->
      <div class="hidden md:flex items-center gap-2">
        <div
          class="flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 px-3 py-1.5 text-xs text-[#f0d28c]"
        >
          <span class="font-semibold">{{ t(store.activeLounge.nameKey) }}</span>
          <span class="tabular-nums text-[10px] text-white/55">
            ${{ store.activeLounge.minBet }}–${{ store.activeLounge.maxBet.toLocaleString('en-US') }}
          </span>
        </div>

        <button
          id="btn-leave-table"
          type="button"
          :disabled="!store.canLeaveTable"
          class="rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-white/85 transition hover:border-[#d9b466]/55 hover:bg-white/[0.1] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          :title="!store.canLeaveTable ? t('topbar.leaveTableMidHandTitle') : t('topbar.leaveTable')"
          @click="store.leaveTable()"
        >
          ← {{ t('topbar.leaveTable') }}
        </button>
      </div>
    </div>

    <!-- Center/Right: Bankroll & Controls -->
    <div class="flex items-center gap-2.5 sm:gap-3">
      <!-- Bankroll pill -->
      <div
        class="flex items-center gap-2.5 rounded-xl border border-[#d9b466]/35 bg-black/35 px-3.5 py-1.5"
      >
        <span class="text-[11px] uppercase tracking-wider text-[#d9b466]/80">{{ t('topbar.bankroll') }}</span>
        <span class="tabular-nums text-base font-bold text-[#f7e7ba]">
          ${{ store.availableBalance.toLocaleString('en-US') }}
        </span>
        <button
          v-if="isBankrupt"
          id="btn-refill-bankroll"
          type="button"
          class="ml-1 rounded-md bg-[#d9b466] px-2 py-0.5 text-xs font-bold text-[#171207] transition hover:bg-[#f0d28c] cursor-pointer"
          @click="store.refillBankroll()"
        >
          {{ t('topbar.refill') }}
        </button>
      </div>

      <!-- Coach Mode Quick Toggle -->
      <button
        id="btn-toggle-coach"
        type="button"
        class="flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition cursor-pointer"
        :class="
          store.settings.coachEnabled
            ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25'
            : 'border-white/10 bg-white/[0.04] text-white/65 hover:border-white/25 hover:text-white'
        "
        :title="store.settings.coachEnabled ? t('topbar.coachDisableTitle') : t('topbar.coachEnableTitle')"
        :aria-label="t('topbar.coachToggleAria')"
        @click="store.toggleCoach()"
      >
        <span
          class="inline-block h-1.5 w-1.5 rounded-full"
          :class="store.settings.coachEnabled ? 'bg-emerald-400' : 'bg-white/35'"
        />
        <span>{{ t('topbar.coach') }}</span>
      </button>

      <!-- AI Tablemates Quick Toggle -->
      <button
        id="btn-toggle-ai-seats"
        type="button"
        class="hidden md:flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition cursor-pointer"
        :class="
          store.settings.aiTablematesEnabled
            ? 'border-[#d9b466]/45 bg-[#d9b466]/14 text-[#f5dea4] hover:bg-[#d9b466]/22'
            : 'border-white/10 bg-white/[0.04] text-white/65 hover:border-white/25 hover:text-white'
        "
        :title="
          store.settings.aiTablematesEnabled
            ? t('topbar.tablematesDisableTitle')
            : t('topbar.tablematesEnableTitle')
        "
        @click="store.toggleAiTablemates()"
      >
        <span
          class="inline-block h-1.5 w-1.5 rounded-full"
          :class="store.settings.aiTablematesEnabled ? 'bg-[#d9b466]' : 'bg-white/35'"
        />
        <span>{{ t('topbar.tablemates') }}</span>
      </button>

      <!-- Compact Language Switcher -->
      <div ref="localeMenuRef" class="relative">
        <button
          id="btn-locale-menu"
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
            :id="`topbar-locale-${code}`"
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
        id="btn-toggle-sound"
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

      <!-- Stats Button -->
      <button
        id="btn-open-stats"
        type="button"
        class="flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-white/85 transition hover:border-[#d9b466]/40 hover:bg-white/[0.08] hover:text-white cursor-pointer"
        @click="emit('openStats')"
      >
        <span>{{ t('topbar.stats') }}</span>
      </button>

      <!-- Settings Button -->
      <button
        id="btn-open-settings"
        type="button"
        class="flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-white/85 transition hover:border-[#d9b466]/40 hover:bg-white/[0.08] hover:text-white cursor-pointer"
        @click="emit('openSettings')"
      >
        <span>{{ t('topbar.settings') }}</span>
      </button>
    </div>
  </header>
</template>
