<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '@renderer/stores/gameStore'
import { useI18n } from '@renderer/composables/useI18n'

const store = useGameStore()
const { t } = useI18n()

interface ChipDef {
  value: number
  label: string
  bg: string
  ring: string
  text: string
}

const CHIPS: ChipDef[] = [
  {
    value: 5,
    label: '$5',
    bg: 'bg-gradient-to-b from-[#c83232] to-[#8c1d1d]',
    ring: 'border-white/75',
    text: 'text-white'
  },
  {
    value: 25,
    label: '$25',
    bg: 'bg-gradient-to-b from-[#1f8a5b] to-[#115738]',
    ring: 'border-[#f4e5c0]/80',
    text: 'text-white'
  },
  {
    value: 100,
    label: '$100',
    bg: 'bg-gradient-to-b from-[#2b303a] to-[#12151a]',
    ring: 'border-[#d9b466]/85',
    text: 'text-[#f3d796]'
  },
  {
    value: 500,
    label: '$500',
    bg: 'bg-gradient-to-b from-[#d9b466] to-[#9b762e]',
    ring: 'border-[#fff7df]/85',
    text: 'text-[#1c1406]'
  }
]

const isRoundOver = computed(() => store.round.phase === 'round-over')

const displayBet = computed(() =>
  isRoundOver.value ? store.round.lastBet : store.round.stagedBet
)

const canAddChip = (val: number): boolean => {
  if (store.isDealerAnimating) return false
  if (isRoundOver.value) {
    return store.round.bankroll >= val
  }
  return store.availableBalance >= val
}

const dealLabel = computed(() => {
  if (isRoundOver.value && store.round.lastBet > 0 && store.round.bankroll >= store.round.lastBet) {
    return t('bet.redeal', { amount: store.round.lastBet.toLocaleString('en-US') })
  }
  return t('bet.deal')
})
</script>

<template>
  <div class="flex flex-nowrap items-center justify-between gap-4 w-full max-w-5xl mx-auto">
    <!-- Left: Bet readout & quick modifiers -->
    <div class="flex items-center gap-2.5 shrink-0">
      <div class="rounded-xl border border-white/10 bg-black/30 px-3.5 py-1.5 text-left min-w-[104px]">
        <div class="text-[10px] uppercase tracking-[0.14em] text-white/50">
          {{ isRoundOver ? t('bet.lastBet') : t('bet.currentBet') }}
        </div>
        <div class="tabular-nums text-base font-bold text-[#f0d28c] leading-tight">
          ${{ displayBet.toLocaleString('en-US') }}
        </div>
      </div>

      <div class="flex items-center gap-1.5">
        <button
          id="btn-clear-bet"
          type="button"
          class="rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-white/80 transition hover:bg-white/[0.1] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          :disabled="!isRoundOver && store.round.stagedBet === 0"
          @click="store.clearStagedBet()"
        >
          {{ t('bet.clear') }}
        </button>

        <button
          v-if="store.round.lastBet > 0 && !isRoundOver && store.round.stagedBet === 0"
          id="btn-rebet"
          type="button"
          class="rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-white/80 transition hover:bg-white/[0.1] disabled:opacity-35 cursor-pointer"
          :disabled="store.round.bankroll <= 0"
          @click="store.rebet()"
        >
          {{ t('bet.repeat') }}
        </button>

        <button
          id="btn-double-bet"
          type="button"
          class="rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-white/80 transition hover:bg-white/[0.1] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          :disabled="displayBet === 0 || store.round.bankroll <= 0"
          @click="store.doubleStagedBet()"
        >
          {{ t('bet.doubleBet') }}
        </button>

        <button
          id="btn-all-in"
          type="button"
          class="rounded-lg border border-[#d9b466]/30 bg-[#d9b466]/10 px-2.5 py-1.5 text-xs font-medium text-[#f0d28c] transition hover:bg-[#d9b466]/20 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          :disabled="store.round.bankroll <= 0"
          @click="store.allIn()"
        >
          {{ t('bet.allIn') }}
        </button>
      </div>
    </div>

    <!-- Center: Tactile Casino Chips -->
    <div class="flex items-center gap-2.5 sm:gap-3 shrink-0">
      <button
        v-for="chip in CHIPS"
        :key="chip.value"
        :id="`btn-chip-${chip.value}`"
        type="button"
        class="casino-chip flex h-13 w-13 items-center justify-center border-[3px] border-dashed cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
        :class="[chip.bg, chip.ring, chip.text]"
        :disabled="!canAddChip(chip.value)"
        @click="store.addChip(chip.value)"
      >
        <span
          class="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/15 tabular-nums text-xs font-bold"
        >
          {{ chip.label }}
        </span>
      </button>
    </div>

    <!-- Right: Deal CTA -->
    <div class="flex items-center justify-end shrink-0 min-w-[168px]">
      <button
        id="btn-deal"
        type="button"
        class="flex items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#e7c578] to-[#b88c38] px-5 py-2.5 text-sm font-bold tracking-wide text-[#1a1306] shadow-[0_8px_22px_rgba(217,180,102,0.32)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-35 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
        :disabled="!store.canDeal"
        @click="store.deal()"
      >
        <span>{{ dealLabel }}</span>
        <kbd
          class="hidden sm:inline-block rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#1a1306]/80"
        >
          {{ t('bet.spaceHint') }}
        </kbd>
      </button>
    </div>
  </div>
</template>
