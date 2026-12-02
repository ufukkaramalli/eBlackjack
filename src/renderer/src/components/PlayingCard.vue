<script setup lang="ts">
import { computed } from 'vue'
import type { Card } from '@shared/types'

const props = withDefaults(
  defineProps<{
    card: Card
    compact?: boolean
  }>(),
  {
    compact: false
  }
)

const SUIT_SYMBOLS: Record<Card['suit'], string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣'
}

const isRed = computed(() => props.card.suit === 'hearts' || props.card.suit === 'diamonds')
const suitSymbol = computed(() => SUIT_SYMBOLS[props.card.suit])
const isCourt = computed(() => ['J', 'Q', 'K'].includes(props.card.rank))
const isAce = computed(() => props.card.rank === 'A')

const colorClass = computed(() => (isRed.value ? 'text-[#b91c1c]' : 'text-[#14171c]'))

const sizeClass = computed(() =>
  props.compact
    ? 'w-[74px] h-[106px] sm:w-[82px] sm:h-[118px]'
    : 'w-[86px] h-[124px] sm:w-[98px] sm:h-[140px]'
)
</script>

<template>
  <div class="card-scene shrink-0" :class="sizeClass">
    <div class="card-inner" :class="{ 'is-flipped': !card.faceUp }">
      <!-- Card Front -->
      <div
        class="card-face card-face-front flex flex-col justify-between overflow-hidden p-1.5 sm:p-2"
        :class="colorClass"
      >
        <!-- Top-left index -->
        <div class="flex flex-col items-center self-start leading-none">
          <span class="font-bold tracking-tight" :class="compact ? 'text-[13px]' : 'text-[15px]'">
            {{ card.rank }}
          </span>
          <span :class="compact ? 'text-[11px]' : 'text-[13px]'">{{ suitSymbol }}</span>
        </div>

        <!-- Center emblem -->
        <div class="flex flex-1 items-center justify-center overflow-hidden">
          <div
            v-if="isCourt"
            class="flex flex-col items-center justify-center rounded-md border px-2 py-1"
            :class="isRed ? 'border-[#b91c1c]/25 bg-[#b91c1c]/[0.04]' : 'border-[#14171c]/20 bg-[#14171c]/[0.04]'"
          >
            <span class="font-casino font-bold leading-none" :class="compact ? 'text-lg' : 'text-xl'">
              {{ card.rank }}
            </span>
            <span class="leading-none opacity-85" :class="compact ? 'text-xs mt-0.5' : 'text-sm mt-0.5'">
              {{ suitSymbol }}
            </span>
          </div>
          <span
            v-else-if="isAce"
            class="leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.12)]"
            :class="compact ? 'text-3xl' : 'text-4xl'"
          >
            {{ suitSymbol }}
          </span>
          <span v-else class="leading-none opacity-90" :class="compact ? 'text-2xl' : 'text-3xl'">
            {{ suitSymbol }}
          </span>
        </div>

        <!-- Bottom-right inverted index -->
        <div class="flex flex-col items-center self-end leading-none rotate-180">
          <span class="font-bold tracking-tight" :class="compact ? 'text-[13px]' : 'text-[15px]'">
            {{ card.rank }}
          </span>
          <span :class="compact ? 'text-[11px]' : 'text-[13px]'">{{ suitSymbol }}</span>
        </div>
      </div>

      <!-- Card Back -->
      <div class="card-face card-face-back p-1.5">
        <div
          class="card-back-pattern flex h-full w-full items-center justify-center rounded-[6px] border border-[#d9b466]/45"
        >
          <div
            class="flex h-8 w-8 items-center justify-center rounded-full border border-[#d9b466]/55 bg-[#101a2c]/90 text-[#d9b466] text-xs font-casino"
          >
            ♠
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
