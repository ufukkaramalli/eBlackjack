<script setup lang="ts">
import { computed } from 'vue'
import type { AiSeatState, HandOutcome, Suit } from '@shared/types'
import { evaluateHand } from '@shared/engine/hand'
import { useI18n } from '@renderer/composables/useI18n'
import SuitIcon from './SuitIcon.vue'

const props = defineProps<{
  seat: AiSeatState
}>()

const { t } = useI18n()

const handEval = computed(() =>
  props.seat.cards.length > 0 ? evaluateHand(props.seat.cards, { countHidden: true }) : null
)

function isRedSuit(suit: Suit): boolean {
  return suit === 'hearts' || suit === 'diamonds'
}

const avatarClass = computed(() => {
  switch (props.seat.profile.accent) {
    case 'emerald':
      return 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
    case 'rose':
      return 'border-rose-400/50 bg-rose-500/20 text-rose-100'
    case 'amber':
      return 'border-amber-300/50 bg-amber-500/20 text-amber-100'
    default:
      return 'border-slate-300/45 bg-white/10 text-slate-100'
  }
})

function outcomePill(outcome: HandOutcome): { text: string; classes: string } | null {
  switch (outcome) {
    case 'blackjack':
      return { text: t('hand.outcome.blackjack'), classes: 'bg-[#d9b466] text-[#171207]' }
    case 'win':
      return { text: t('hand.outcome.win'), classes: 'bg-emerald-500/85 text-emerald-950' }
    case 'push':
      return { text: t('hand.outcome.push'), classes: 'bg-stone-200/90 text-stone-900' }
    case 'bust':
      return { text: t('hand.outcome.bust'), classes: 'bg-red-600/90 text-white' }
    case 'lose':
      return { text: t('hand.outcome.lose'), classes: 'bg-red-900/85 text-red-100' }
    default:
      return null
  }
}

const badge = computed(() => {
  if (props.seat.outcome !== 'pending') {
    return outcomePill(props.seat.outcome)
  }
  if (props.seat.lastActionKey) {
    return {
      text: t(props.seat.lastActionKey),
      classes: props.seat.isActive
        ? 'bg-[#d9b466]/25 text-[#f5dea4] border border-[#d9b466]/50'
        : 'bg-white/10 text-white/80'
    }
  }
  return null
})
</script>

<template>
  <div
    :id="`ai-seat-${seat.seat}`"
    class="w-[168px] rounded-xl border bg-[#0a0c0f]/82 px-3 py-2.5 text-xs text-slate-100 shadow-lg backdrop-blur-md transition-all duration-200"
    :class="
      seat.isActive
        ? 'border-[#d9b466] shadow-[0_0_20px_rgba(217,180,102,0.35)] -translate-y-0.5'
        : 'border-white/12'
    "
  >
    <!-- Seat Header: Avatar, Name, Bet -->
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2 min-w-0">
        <div
          class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold"
          :class="avatarClass"
        >
          {{ seat.profile.initials }}
        </div>
        <div class="min-w-0">
          <div class="truncate text-xs font-semibold text-white leading-tight">
            {{ seat.profile.name }}
          </div>
          <div class="text-[10px] text-white/50 leading-tight">
            {{ t(`ai.style.${seat.profile.style}`) }}
          </div>
        </div>
      </div>

      <span class="tabular-nums shrink-0 rounded-md bg-black/45 px-1.5 py-0.5 text-[10px] font-semibold text-[#f0d28c]">
        ${{ seat.bet.toLocaleString('en-US') }}
      </span>
    </div>

    <!-- Mini Cards Fan -->
    <div v-if="seat.cards.length > 0" class="mt-2.5 flex items-center justify-between gap-2">
      <TransitionGroup name="mini-card-deal" tag="div" class="flex items-center">
        <div
          v-for="(card, idx) in seat.cards"
          :key="card.id"
          class="relative flex h-12 w-8 flex-col items-start justify-between rounded-md border border-black/25 bg-[#f4f6fa] p-1 shadow"
          :style="{ marginLeft: idx === 0 ? '0px' : '-10px', zIndex: idx + 1 }"
        >
          <span
            class="card-rank-font text-[10px] font-bold leading-none"
            :class="isRedSuit(card.suit) ? 'text-[#c8233c]' : 'text-[#0e1217]'"
          >
            {{ card.rank }}
          </span>
          <SuitIcon
            :suit="card.suit"
            class="h-3.5 w-3.5 self-center"
            :class="isRedSuit(card.suit) ? 'text-[#c8233c]' : 'text-[#0e1217]'"
          />
        </div>
      </TransitionGroup>

      <span
        v-if="handEval"
        class="tabular-nums rounded-full border border-white/15 bg-black/50 px-2 py-0.5 text-[11px] font-bold text-white"
      >
        {{ handEval.total }}
      </span>
    </div>

    <!-- Outcome / Action Pill -->
    <div v-if="badge" class="mt-2 flex items-center justify-between">
      <Transition name="fade" mode="out-in">
        <span
          :key="badge.text"
          class="rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide"
          :class="badge.classes"
        >
          {{ badge.text }}
        </span>
      </Transition>
      <span v-if="seat.isDoubled" class="text-[10px] font-semibold text-[#f0d28c]">2x</span>
    </div>
  </div>
</template>
