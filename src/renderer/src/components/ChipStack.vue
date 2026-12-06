<script setup lang="ts">
import { computed } from 'vue'
import type { TableTheme } from '@shared/types'
import { decomposeChipStack, splitChipColumns } from '@shared/engine/chips'
import { useGameStore } from '@renderer/stores/gameStore'
import CasinoChip from './CasinoChip.vue'

const props = withDefaults(
  defineProps<{
    amount: number
    variant?: 'bet' | 'payout' | 'insurance'
    size?: 'sm' | 'md'
    showLabel?: boolean
    loungeChips?: readonly number[]
    theme?: TableTheme
  }>(),
  {
    variant: 'bet',
    size: 'md',
    showLabel: true
  }
)

const store = useGameStore()

const activeLoungeChips = computed(() => props.loungeChips ?? store.loungeChips)
const activeTheme = computed<TableTheme>(() => props.theme ?? store.settings.theme)

const stacks = computed<number[][]>(() => {
  const flat = decomposeChipStack(props.amount, activeLoungeChips.value, 12)
  return splitChipColumns(flat, 6)
})

const chipSize = computed(() => (props.size === 'sm' ? 32 : 42))
const stackStep = computed(() => (props.size === 'sm' ? 4 : 5))
const chipThickness = computed(() => (props.size === 'sm' ? 2.5 : 3.5))

const labelText = computed(() => {
  const formatted = `$${props.amount.toLocaleString('en-US')}`
  return props.variant === 'payout' ? `+${formatted}` : formatted
})
</script>

<template>
  <div v-if="amount > 0" class="inline-flex flex-col items-center">
    <div class="relative flex items-end justify-center gap-1.5">
      <div
        v-for="(col, colIdx) in stacks"
        :key="colIdx"
        class="relative"
        :style="{
          width: `${chipSize}px`,
          height: `${chipSize + Math.max(col.length - 1, 0) * stackStep}px`
        }"
      >
        <!-- Ambient shadow cast onto felt -->
        <div
          class="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full bg-black/55 blur-[4px]"
          :style="{
            width: `${chipSize + 4}px`,
            height: `${Math.round(chipSize * 0.42)}px`
          }"
        />

        <TransitionGroup name="chip-drop">
          <div
            v-for="(val, idx) in col"
            :key="`${colIdx}-${idx}-${val}`"
            class="absolute left-0"
            :style="{
              bottom: `${idx * stackStep}px`,
              zIndex: idx + 1
            }"
          >
            <CasinoChip
              :value="val"
              :theme="activeTheme"
              :size="chipSize"
              :thickness="chipThickness"
              :show-face-text="idx === col.length - 1"
            />
          </div>
        </TransitionGroup>
      </div>
    </div>

    <span
      v-if="showLabel"
      class="mt-1.5 tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold tracking-wide shadow"
      :class="
        variant === 'payout'
          ? 'bg-emerald-500/90 text-emerald-950'
          : variant === 'insurance'
            ? 'bg-amber-400/20 text-[#f4da9c] border border-[#d9b466]/40'
            : 'bg-black/55 text-[#f4da9c] border border-[#d9b466]/35'
      "
    >
      {{ labelText }}
    </span>
  </div>
</template>
