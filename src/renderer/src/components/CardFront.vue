<script setup lang="ts">
import { computed } from 'vue'
import type { Card } from '@shared/types'
import logoMark from '@renderer/assets/logo-mark.png'
import courtJDark from '@renderer/assets/cards/court-j-dark.png'
import courtJRed from '@renderer/assets/cards/court-j-red.png'
import courtQDark from '@renderer/assets/cards/court-q-dark.png'
import courtQRed from '@renderer/assets/cards/court-q-red.png'
import courtKDark from '@renderer/assets/cards/court-k-dark.png'
import courtKRed from '@renderer/assets/cards/court-k-red.png'
import SuitIcon from './SuitIcon.vue'
import {
  type CourtArtKey,
  getCourtArtKey,
  getPipLayout,
  getSuitColorTone
} from './cardLayout'

const props = withDefaults(
  defineProps<{
    card: Card
    compact?: boolean
  }>(),
  {
    compact: false
  }
)

const COURT_ART_MAP: Record<CourtArtKey, string> = {
  'j-dark': courtJDark,
  'j-red': courtJRed,
  'q-dark': courtQDark,
  'q-red': courtQRed,
  'k-dark': courtKDark,
  'k-red': courtKRed
}

const isRed = computed(() => getSuitColorTone(props.card.suit) === 'red')
const isAce = computed(() => props.card.rank === 'A')
const isAceOfSpades = computed(() => props.card.rank === 'A' && props.card.suit === 'spades')
const isTen = computed(() => props.card.rank === '10')

const pips = computed(() => getPipLayout(props.card.rank))
const courtArtSrc = computed(() => {
  const key = getCourtArtKey(props.card.rank, props.card.suit)
  return key ? COURT_ART_MAP[key] : null
})

const colorClass = computed(() => (isRed.value ? 'text-[#d11d3b]' : 'text-[#0e1116]'))

const rankTextClass = computed(() => {
  if (props.compact) {
    return isTen.value ? 'text-[10px] tracking-[-0.09em]' : 'text-[11.5px] tracking-[-0.03em]'
  }
  return isTen.value
    ? 'text-[11px] sm:text-[12.5px] tracking-[-0.09em]'
    : 'text-[13px] sm:text-[14.5px] tracking-[-0.03em]'
})

const pipSizeClass = computed(() => {
  const dense = pips.value.length >= 7
  if (props.compact) {
    return dense ? 'h-[8.5px] w-[8.5px] sm:h-[9.5px] sm:w-[9.5px]' : 'h-[10.5px] w-[10.5px] sm:h-[12px] sm:w-[12px]'
  }
  return dense ? 'h-[10.5px] w-[10.5px] sm:h-[12.5px] sm:w-[12.5px]' : 'h-[13px] w-[13px] sm:h-[15px] sm:w-[15px]'
})
</script>

<template>
  <div
    class="card-face card-face-front overflow-hidden select-none"
    :class="colorClass"
  >
    <!-- Top-left corner index (always visible in -28px/-32px overlapped hands) -->
    <div
      class="absolute z-20 flex flex-col items-center leading-none"
      :class="compact ? 'top-[4px] left-[3px] w-[13px]' : 'top-[5px] left-[3.5px] w-[16px] sm:w-[18px]'"
    >
      <span class="card-rank-font font-bold" :class="rankTextClass">
        {{ card.rank }}
      </span>
      <SuitIcon
        :suit="card.suit"
        :class="compact ? 'mt-[1.5px] h-[8.5px] w-[8.5px]' : 'mt-[2px] h-[9.5px] w-[9.5px] sm:h-[11px] sm:w-[11px]'"
      />
    </div>

    <!-- Bottom-right inverted corner index -->
    <div
      class="absolute z-20 flex flex-col items-center leading-none rotate-180"
      :class="compact ? 'bottom-[4px] right-[3px] w-[13px]' : 'bottom-[5px] right-[3.5px] w-[16px] sm:w-[18px]'"
    >
      <span class="card-rank-font font-bold" :class="rankTextClass">
        {{ card.rank }}
      </span>
      <SuitIcon
        :suit="card.suit"
        :class="compact ? 'mt-[1.5px] h-[8.5px] w-[8.5px]' : 'mt-[2px] h-[9.5px] w-[9.5px] sm:h-[11px] sm:w-[11px]'"
      />
    </div>

    <!-- Center Architectural Window -->
    <div
      class="absolute"
      :class="
        compact
          ? 'inset-x-[15px] inset-y-[7px] sm:inset-x-[16px] sm:inset-y-[8px]'
          : 'inset-x-[18px] inset-y-[8px] sm:inset-x-[21px] sm:inset-y-[10px]'
      "
    >
      <!-- J / Q / K Illustrated Architectural Chrome Court Card -->
      <div
        v-if="courtArtSrc"
        class="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[4px] border bg-[#f2f5fa]"
        :class="isRed ? 'border-[#d11d3b]/40' : 'border-[#5c6674]/45'"
      >
        <img
          :src="courtArtSrc"
          :alt="`${card.rank} ${card.suit}`"
          draggable="false"
          class="h-full w-full object-contain object-center px-[1px] py-[8px] sm:py-[10px]"
        />
        <!-- Subtle top/bottom architectural suit crests framing the uncropped court portrait -->
        <SuitIcon
          :suit="card.suit"
          class="pointer-events-none absolute top-[3px] left-1/2 -translate-x-1/2 opacity-75"
          :class="compact ? 'h-[6px] w-[6px]' : 'h-[7px] w-[7px] sm:h-[8px] sm:w-[8px]'"
        />
        <SuitIcon
          :suit="card.suit"
          class="pointer-events-none absolute bottom-[3px] left-1/2 -translate-x-1/2 rotate-180 opacity-75"
          :class="compact ? 'h-[6px] w-[6px]' : 'h-[7px] w-[7px] sm:h-[8px] sm:w-[8px]'"
        />
        <!-- Crisp architectural chrome corner registration ticks -->
        <svg
          viewBox="0 0 100 140"
          fill="none"
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path
            d="M4 11 L11 4 M89 4 L96 11 M4 129 L11 136 M89 136 L96 129"
            :stroke="isRed ? '#d11d3b' : '#4a5462'"
            stroke-width="1.4"
            stroke-opacity="0.55"
          />
          <line x1="18" y1="8" x2="38" y2="8" :stroke="isRed ? '#d11d3b' : '#6d7682'" stroke-width="0.9" stroke-opacity="0.35" />
          <line x1="62" y1="8" x2="82" y2="8" :stroke="isRed ? '#d11d3b' : '#6d7682'" stroke-width="0.9" stroke-opacity="0.35" />
          <line x1="18" y1="132" x2="38" y2="132" :stroke="isRed ? '#d11d3b' : '#6d7682'" stroke-width="0.9" stroke-opacity="0.35" />
          <line x1="62" y1="132" x2="82" y2="132" :stroke="isRed ? '#d11d3b' : '#6d7682'" stroke-width="0.9" stroke-opacity="0.35" />
        </svg>
      </div>

      <!-- Ace Centerpiece (Architectural Chrome Crest) -->
      <div
        v-else-if="isAce"
        class="relative flex h-full w-full items-center justify-center rounded-[4px] border border-[#b9c2ce]/45 bg-[#f7f9fc]/60"
      >
        <!-- Concentric architectural hairline diamond -->
        <svg
          viewBox="0 0 100 140"
          fill="none"
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 h-full w-full"
        >
          <polygon
            points="50,24 88,70 50,116 12,70"
            :stroke="isRed ? '#d11d3b' : '#6d7682'"
            stroke-width="0.9"
            stroke-opacity="0.32"
          />
          <polygon
            points="50,34 80,70 50,106 20,70"
            :stroke="isRed ? '#d11d3b' : '#434c59'"
            stroke-width="1.1"
            stroke-opacity="0.45"
          />
          <line x1="50" y1="8" x2="50" y2="18" stroke="#9aa4b2" stroke-width="0.9" stroke-opacity="0.55" />
          <line x1="50" y1="122" x2="50" y2="132" stroke="#9aa4b2" stroke-width="0.9" stroke-opacity="0.55" />
        </svg>

        <div class="relative z-10 flex items-center justify-center">
          <SuitIcon
            :suit="card.suit"
            class="drop-shadow-[0_1px_2px_rgba(10,12,15,0.16)]"
            :class="compact ? 'h-[30px] w-[30px] sm:h-[34px] sm:w-[34px]' : 'h-[36px] w-[36px] sm:h-[42px] sm:w-[42px]'"
          />
          <!-- Signature e21 micro-seal embedded inside the Ace of Spades -->
          <img
            v-if="isAceOfSpades"
            :src="logoMark"
            alt=""
            aria-hidden="true"
            draggable="false"
            class="pointer-events-none absolute top-[46%] left-1/2 -translate-x-1/2 -translate-y-1/2 object-contain opacity-95"
            :class="compact ? 'w-[13px]' : 'w-[16px] sm:w-[18px]'"
          />
        </div>
      </div>

      <!-- 2..10 Authentic Symmetrical Pip Grid -->
      <div
        v-else
        class="relative h-full w-full rounded-[4px] border border-[#c4ccd6]/32"
      >
        <div
          v-for="(pip, idx) in pips"
          :key="idx"
          class="absolute -translate-x-1/2 -translate-y-1/2 leading-none"
          :style="{ left: `${pip.x}%`, top: `${pip.y}%` }"
          :class="{ 'rotate-180': pip.inverted }"
        >
          <SuitIcon :suit="card.suit" :class="pipSizeClass" />
        </div>
      </div>
    </div>
  </div>
</template>
