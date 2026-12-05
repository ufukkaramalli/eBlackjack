<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '@renderer/stores/gameStore'
import logoMark from '@renderer/assets/logo-mark.png'

const emit = defineEmits<{
  openStats: []
  openSettings: []
}>()

const store = useGameStore()

const isBankrupt = computed(
  () =>
    (store.round.phase === 'betting' || store.round.phase === 'round-over') &&
    store.round.bankroll < 5 &&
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
            {{ store.settings.deckCount }} Deste · {{ store.settings.dealerHitsSoft17 ? 'H17' : 'S17' }}
          </p>
        </div>
      </div>

      <!-- Shoe remaining meter -->
      <div class="hidden sm:flex items-center gap-2.5 rounded-lg bg-black/25 px-3 py-1.5 border border-white/10">
        <span class="text-[11px] uppercase tracking-wider text-white/55">Shoe</span>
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
    </div>

    <!-- Center/Right: Bankroll & Controls -->
    <div class="flex items-center gap-2.5 sm:gap-3">
      <!-- Bankroll pill -->
      <div
        class="flex items-center gap-2.5 rounded-xl border border-[#d9b466]/35 bg-black/35 px-3.5 py-1.5"
      >
        <span class="text-[11px] uppercase tracking-wider text-[#d9b466]/80">Kasa</span>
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
          Yenile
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
        :title="store.settings.coachEnabled ? 'Strateji Koçunu Kapat' : 'Strateji Koçunu Aç'"
        @click="store.toggleCoach()"
      >
        <span
          class="inline-block h-1.5 w-1.5 rounded-full"
          :class="store.settings.coachEnabled ? 'bg-emerald-400' : 'bg-white/35'"
        />
        <span>Koç</span>
      </button>

      <!-- Sound Toggle -->
      <button
        id="btn-toggle-sound"
        type="button"
        class="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/80 transition hover:border-[#d9b466]/40 hover:bg-white/[0.08] hover:text-white cursor-pointer"
        :title="store.settings.soundEnabled ? 'Sesi Kapat' : 'Sesi Aç'"
        :aria-label="store.settings.soundEnabled ? 'Sesi Kapat' : 'Sesi Aç'"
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
        <span>İstatistikler</span>
      </button>

      <!-- Settings Button -->
      <button
        id="btn-open-settings"
        type="button"
        class="flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-white/85 transition hover:border-[#d9b466]/40 hover:bg-white/[0.08] hover:text-white cursor-pointer"
        @click="emit('openSettings')"
      >
        <span>Ayarlar</span>
      </button>
    </div>
  </header>
</template>
