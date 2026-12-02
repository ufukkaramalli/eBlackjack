<script setup lang="ts">
import { computed } from 'vue'
import type { Card, HandOutcome } from '@shared/types'
import { evaluateHand, formatHandScore } from '@shared/engine/hand'
import PlayingCard from './PlayingCard.vue'

const props = withDefaults(
  defineProps<{
    label: string
    cards: Card[]
    bet?: number
    isSplit?: boolean
    isDoubled?: boolean
    isActive?: boolean
    isDealer?: boolean
    outcome?: HandOutcome
    payout?: number
    compact?: boolean
    showDualSoft?: boolean
  }>(),
  {
    bet: 0,
    isSplit: false,
    isDoubled: false,
    isActive: false,
    isDealer: false,
    outcome: 'pending',
    payout: 0,
    compact: false,
    showDualSoft: false
  }
)

const evaluation = computed(() =>
  evaluateHand(props.cards, {
    countHidden: false,
    isSplit: props.isSplit
  })
)

const scoreText = computed(() =>
  formatHandScore(props.cards, {
    countHidden: false,
    isSplit: props.isSplit,
    showDualSoft: props.showDualSoft
  })
)

const outcomeBadge = computed(() => {
  switch (props.outcome) {
    case 'blackjack':
      return {
        text: 'BLACKJACK!',
        classes: 'bg-[#d9b466] text-[#171207] font-bold shadow-lg'
      }
    case 'win':
      return {
        text: 'KAZANDIN',
        classes: 'bg-emerald-500 text-emerald-950 font-bold shadow-lg'
      }
    case 'push':
      return {
        text: 'BERABERE',
        classes: 'bg-stone-200 text-stone-900 font-semibold shadow-md'
      }
    case 'bust':
      return {
        text: 'BUST',
        classes: 'bg-red-600 text-white font-bold shadow-lg'
      }
    case 'lose':
      return {
        text: 'KAYIP',
        classes: 'bg-red-900/90 text-red-100 border border-red-400/30 font-semibold'
      }
    default:
      return null
  }
})

const netDelta = computed(() => {
  if (props.outcome === 'pending' || props.bet <= 0) return null
  const diff = props.payout - props.bet
  if (diff > 0) return `+$${diff.toLocaleString('en-US')}`
  if (diff < 0) return `-$${Math.abs(diff).toLocaleString('en-US')}`
  return '$0'
})
</script>

<template>
  <div
    class="relative flex flex-col items-center rounded-2xl px-4 py-3 transition-all duration-200"
    :class="[
      isActive
        ? 'bg-white/[0.06] ring-1 ring-[#d9b466]/60 shadow-[0_0_32px_rgba(217,180,102,0.14)]'
        : 'bg-transparent'
    ]"
  >
    <!-- Header row: Label + Score pill -->
    <div class="mb-2.5 flex items-center gap-2.5">
      <span class="text-xs font-medium uppercase tracking-[0.16em] text-white/65">
        {{ label }}
      </span>
      <span
        v-if="scoreText"
        class="tabular-nums rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide transition-colors"
        :class="[
          evaluation.isBust
            ? 'bg-red-600/90 text-white'
            : evaluation.total === 21
              ? 'bg-[#d9b466] text-[#1a1306]'
              : 'bg-black/45 text-white border border-white/15'
        ]"
      >
        {{ scoreText }}
      </span>
      <span
        v-if="isDoubled"
        class="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200 border border-amber-300/30"
      >
        2x
      </span>
    </div>

    <!-- Cards fan -->
    <div class="relative flex min-h-[124px] sm:min-h-[140px] items-center justify-center">
      <TransitionGroup
        v-if="cards.length > 0"
        name="card-deal"
        tag="div"
        class="flex items-center justify-center"
      >
        <div
          v-for="(card, index) in cards"
          :key="card.id"
          :style="{
            marginLeft: index === 0 ? '0px' : compact ? '-28px' : '-32px',
            zIndex: index + 1
          }"
        >
          <PlayingCard :card="card" :compact="compact" />
        </div>
      </TransitionGroup>

      <!-- Empty felt card slot -->
      <div
        v-else
        class="flex items-center justify-center rounded-xl border border-dashed border-white/15 bg-black/10"
        :class="compact ? 'w-[74px] h-[106px]' : 'w-[86px] h-[124px] sm:w-[98px] sm:h-[140px]'"
      >
        <span class="font-casino text-xl text-white/15">♠</span>
      </div>

      <!-- Outcome Overlay Pill -->
      <Transition name="fade">
        <div
          v-if="outcomeBadge && !isDealer"
          class="pointer-events-none absolute -bottom-2.5 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full px-3.5 py-1 text-xs tracking-wider"
          :class="outcomeBadge.classes"
        >
          {{ outcomeBadge.text }}
          <span v-if="netDelta" class="ml-1.5 tabular-nums opacity-90">{{ netDelta }}</span>
        </div>
      </Transition>
    </div>

    <!-- Bet chip indicator below player hand -->
    <div v-if="!isDealer && bet > 0" class="mt-4 flex items-center gap-1.5 text-xs text-white/80">
      <span
        class="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#d9b466] bg-[#d9b466]/20 text-[9px] font-bold text-[#f0d28c]"
      >
        $
      </span>
      <span class="tabular-nums font-semibold text-[#f0d28c]">
        ${{ bet.toLocaleString('en-US') }}
      </span>
    </div>
  </div>
</template>
