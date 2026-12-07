<script setup lang="ts">
import { computed } from 'vue'
import type { Card, HandOutcome, TableTheme } from '@shared/types'
import { evaluateHand, formatHandScore } from '@shared/engine/hand'
import { useI18n } from '@renderer/composables/useI18n'
import PlayingCard from './PlayingCard.vue'
import ChipStack from './ChipStack.vue'
import logoMark from '@renderer/assets/logo-mark.png'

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
    loungeChips?: readonly number[]
    theme?: TableTheme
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

const { t } = useI18n()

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
        text: t('hand.outcome.blackjack'),
        classes: 'bg-[#d9b466] text-[#171207] font-bold shadow-lg'
      }
    case 'win':
      return {
        text: t('hand.outcome.win'),
        classes: 'bg-emerald-500 text-emerald-950 font-bold shadow-lg'
      }
    case 'push':
      return {
        text: t('hand.outcome.push'),
        classes: 'bg-stone-200 text-stone-900 font-semibold shadow-md'
      }
    case 'bust':
      return {
        text: t('hand.outcome.bust'),
        classes: 'bg-red-600 text-white font-bold shadow-lg'
      }
    case 'lose':
      return {
        text: t('hand.outcome.lose'),
        classes: 'bg-red-900/90 text-red-100 border border-red-400/30 font-semibold'
      }
    default:
      return null
  }
})

const profitAmount = computed(() => {
  if (props.outcome !== 'win' && props.outcome !== 'blackjack') return 0
  return Math.max(0, props.payout - props.bet)
})

const showTableBetChip = computed(() => {
  if (props.isDealer || props.bet <= 0) return false
  // On lose/bust the house sweeps the bet chips
  if (props.outcome === 'lose' || props.outcome === 'bust') return false
  return true
})
</script>

<template>
  <div
    class="relative flex flex-col items-center rounded-2xl px-4 py-2.5 transition-all duration-250"
    :class="[
      outcome === 'blackjack'
        ? 'bg-[#d9b466]/[0.08] ring-1 ring-[#f0d28c]/75 blackjack-halo'
        : isActive
          ? 'bg-white/[0.06] ring-1 ring-[#d9b466]/60 shadow-[0_0_32px_rgba(217,180,102,0.14)]'
          : 'bg-transparent'
    ]"
  >
    <!-- Header row: Label + Score pill -->
    <div class="mb-2 flex items-center gap-2">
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
    <div class="relative flex min-h-[120px] sm:min-h-[136px] items-center justify-center">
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

      <!-- Empty felt card slot (Architectural Chrome outline) -->
      <div
        v-else
        class="flex items-center justify-center rounded-xl border border-dashed border-[#c4ccd6]/25 bg-black/15"
        :class="compact ? 'w-[74px] h-[106px]' : 'w-[86px] h-[124px] sm:w-[98px] sm:h-[140px]'"
      >
        <img
          :src="logoMark"
          alt=""
          aria-hidden="true"
          draggable="false"
          class="select-none object-contain opacity-22"
          :class="compact ? 'w-9' : 'w-11'"
        />
      </div>

      <!-- Outcome Overlay Pill -->
      <div class="pointer-events-none absolute -bottom-2.5 left-1/2 z-30 -translate-x-1/2">
        <Transition name="outcome-pop">
          <div
            v-if="outcomeBadge && !isDealer"
            class="whitespace-nowrap rounded-full px-3.5 py-1 text-xs tracking-wider"
            :class="outcomeBadge.classes"
          >
            {{ outcomeBadge.text }}
          </div>
        </Transition>
      </div>
    </div>

    <!-- Recessed Gold Betting Circle & 3D Chip Stacks (Player only) -->
    <div
      v-if="!isDealer"
      class="mt-5 flex min-h-[78px] items-end justify-center gap-4"
    >
      <div class="relative flex flex-col items-center justify-end">
        <!-- Fixed true circular gold betting spot painted on the felt -->
        <div
          class="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full border transition-colors duration-200"
          :class="[
            compact ? 'h-[50px] w-[50px]' : 'h-[62px] w-[62px]',
            bet > 0 && showTableBetChip
              ? 'border-[#d9b466]/65 bg-black/25 shadow-[inset_0_2px_10px_rgba(0,0,0,0.45)]'
              : 'border-dashed border-[#d9b466]/30 bg-black/10'
          ]"
        />

        <!-- 3D stacked chips rising out of the betting circle -->
        <div
          class="relative z-10 flex items-end justify-center"
          :class="compact ? 'min-w-[54px] min-h-[68px]' : 'min-w-[66px] min-h-[76px]'"
        >
          <ChipStack
            v-if="showTableBetChip"
            :amount="bet"
            variant="bet"
            :size="compact ? 'sm' : 'md'"
            :lounge-chips="loungeChips"
            :theme="theme"
          />
          <span
            v-else
            class="mb-[38px] text-[10px] font-medium uppercase tracking-[0.16em] text-[#d9b466]/40"
          >
            {{ outcome === 'lose' || outcome === 'bust' ? '—' : t('hand.bet') }}
          </span>
        </div>
      </div>

      <!-- Payout chip stack sliding in on Win / Blackjack -->
      <Transition name="payout-slide">
        <div v-if="profitAmount > 0" class="flex items-end">
          <ChipStack
            :amount="profitAmount"
            variant="payout"
            :size="compact ? 'sm' : 'md'"
            :lounge-chips="loungeChips"
            :theme="theme"
          />
        </div>
      </Transition>
    </div>
  </div>
</template>
