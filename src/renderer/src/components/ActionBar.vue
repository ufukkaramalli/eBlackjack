<script setup lang="ts">
import { useGameStore } from '@renderer/stores/gameStore'
import { useI18n } from '@renderer/composables/useI18n'

const store = useGameStore()
const { t } = useI18n()
</script>

<template>
  <!-- Insurance Decision Prompt -->
  <div
    v-if="store.round.phase === 'insurance'"
    class="flex flex-nowrap items-center justify-center gap-3 w-full max-w-4xl mx-auto"
  >
    <div class="mr-2 text-sm text-white/85 whitespace-nowrap">
      {{ t('action.insurancePrompt') }} —
      <span class="tabular-nums font-bold text-[#f0d28c]">
        ${{ store.insuranceCost.toLocaleString('en-US') }}
      </span>
    </div>

    <button
      id="btn-insurance-yes"
      type="button"
      class="whitespace-nowrap rounded-xl bg-gradient-to-b from-[#e7c578] to-[#b88c38] px-5 py-2.5 text-sm font-bold text-[#1a1306] shadow-lg transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
      :class="store.activeHintAction === 'take-insurance' ? 'ring-2 ring-emerald-300/90 shadow-[0_0_18px_rgba(52,211,153,0.4)]' : ''"
      @click="store.chooseInsurance(true)"
    >
      <span v-if="store.activeHintAction === 'take-insurance'" class="mr-1 text-emerald-950">★</span>
      {{ t('action.takeInsurance') }}
    </button>

    <button
      id="btn-insurance-no"
      type="button"
      class="whitespace-nowrap rounded-xl border border-white/20 bg-white/[0.08] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/[0.15] active:scale-[0.98] cursor-pointer"
      :class="store.activeHintAction === 'decline-insurance' ? 'ring-2 ring-emerald-300/85 shadow-[0_0_18px_rgba(52,211,153,0.35)]' : ''"
      @click="store.chooseInsurance(false)"
    >
      <span v-if="store.activeHintAction === 'decline-insurance'" class="mr-1 text-emerald-300">★</span>
      {{ t('action.declineInsurance') }}
    </button>
  </div>

  <!-- Active Player Turn Actions -->
  <div
    v-else-if="store.round.phase === 'player-turn'"
    class="flex flex-nowrap items-center justify-center gap-3 w-full max-w-4xl mx-auto"
  >
    <button
      id="btn-hit"
      type="button"
      class="flex items-center gap-2.5 whitespace-nowrap rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-700 px-6 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(16,185,129,0.28)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
      :class="store.activeHintAction === 'hit' ? 'ring-2 ring-emerald-300/90 shadow-[0_0_20px_rgba(52,211,153,0.45)]' : ''"
      :disabled="!store.allowHit"
      @click="store.hit()"
    >
      <span v-if="store.activeHintAction === 'hit'" class="text-emerald-200">★</span>
      <span>{{ t('action.hit') }}</span>
      <kbd class="rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-semibold text-white/90">H</kbd>
    </button>

    <button
      id="btn-stand"
      type="button"
      class="flex items-center gap-2.5 whitespace-nowrap rounded-xl bg-gradient-to-b from-stone-200 to-stone-300 px-6 py-2.5 text-sm font-bold text-stone-900 shadow-lg transition hover:brightness-105 active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
      :class="store.activeHintAction === 'stand' ? 'ring-2 ring-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.45)]' : ''"
      :disabled="!store.allowStand"
      @click="store.stand()"
    >
      <span v-if="store.activeHintAction === 'stand'" class="text-emerald-700">★</span>
      <span>{{ t('action.stand') }}</span>
      <kbd class="rounded bg-black/15 px-1.5 py-0.5 text-[10px] font-semibold text-stone-800">S</kbd>
    </button>

    <button
      id="btn-double"
      type="button"
      class="flex items-center gap-2.5 whitespace-nowrap rounded-xl border border-[#d9b466]/55 bg-[#d9b466]/15 px-5 py-2.5 text-sm font-bold text-[#f4da9c] transition hover:bg-[#d9b466]/25 active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
      :class="store.activeHintAction === 'double' ? 'ring-2 ring-emerald-300/90 shadow-[0_0_18px_rgba(52,211,153,0.4)]' : ''"
      :disabled="!store.allowDouble"
      @click="store.doubleDown()"
    >
      <span v-if="store.activeHintAction === 'double'" class="text-emerald-300">★</span>
      <span>{{ t('action.double') }}</span>
      <kbd class="rounded bg-black/30 px-1.5 py-0.5 text-[10px] font-semibold text-[#f4da9c]/90">D</kbd>
    </button>

    <button
      id="btn-split"
      type="button"
      class="flex items-center gap-2.5 whitespace-nowrap rounded-xl border border-white/20 bg-white/[0.07] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/[0.14] active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
      :class="store.activeHintAction === 'split' ? 'ring-2 ring-emerald-300/90 shadow-[0_0_18px_rgba(52,211,153,0.4)]' : ''"
      :disabled="!store.allowSplit"
      @click="store.split()"
    >
      <span v-if="store.activeHintAction === 'split'" class="text-emerald-300">★</span>
      <span>{{ t('action.split') }}</span>
      <kbd class="rounded bg-black/30 px-1.5 py-0.5 text-[10px] font-semibold text-white/80">P</kbd>
    </button>
  </div>

  <!-- Dealer Turn Status -->
  <div
    v-else-if="store.round.phase === 'dealer-turn'"
    class="flex items-center justify-center gap-2.5 w-full text-sm font-medium tracking-wide text-[#f0d28c]"
  >
    <span class="inline-block h-2 w-2 rounded-full bg-[#d9b466] animate-pulse" />
    <span>{{ t('action.dealerDrawing') }}</span>
  </div>
</template>
