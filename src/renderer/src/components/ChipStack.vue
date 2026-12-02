<script setup lang="ts">
import { computed } from 'vue'

interface ChipToken {
  id: string
  value: number
  faceBg: string
  edgeColor: string
  ringColor: string
  textColor: string
}

const props = withDefaults(
  defineProps<{
    amount: number
    variant?: 'bet' | 'payout' | 'insurance'
    size?: 'sm' | 'md'
    showLabel?: boolean
  }>(),
  {
    variant: 'bet',
    size: 'md',
    showLabel: true
  }
)

const DENOMS = [
  {
    value: 500,
    faceBg: 'linear-gradient(155deg, #ecc976 0%, #a57d2d 100%)',
    edgeColor: '#6f5118',
    ringColor: 'rgba(255, 248, 224, 0.85)',
    textColor: '#1f1505'
  },
  {
    value: 100,
    faceBg: 'linear-gradient(155deg, #323845 0%, #11141a 100%)',
    edgeColor: '#090b0f',
    ringColor: 'rgba(217, 180, 102, 0.9)',
    textColor: '#f3d796'
  },
  {
    value: 25,
    faceBg: 'linear-gradient(155deg, #249664 0%, #115638 100%)',
    edgeColor: '#093421',
    ringColor: 'rgba(246, 232, 198, 0.82)',
    textColor: '#ffffff'
  },
  {
    value: 5,
    faceBg: 'linear-gradient(155deg, #cf3636 0%, #861b1b 100%)',
    edgeColor: '#520e0e',
    ringColor: 'rgba(255, 255, 255, 0.82)',
    textColor: '#ffffff'
  },
  {
    value: 1,
    faceBg: 'linear-gradient(155deg, #f3ede0 0%, #cfc5b0 100%)',
    edgeColor: '#8d8371',
    ringColor: 'rgba(42, 54, 74, 0.65)',
    textColor: '#1c2430'
  }
] as const

const stacks = computed<ChipToken[][]>(() => {
  if (props.amount <= 0) return []

  let remaining = Math.floor(props.amount)
  const flat: ChipToken[] = []
  const MAX_CHIPS = 12

  for (const d of DENOMS) {
    while (remaining >= d.value && flat.length < MAX_CHIPS) {
      flat.push({
        id: `${d.value}-${flat.length}`,
        value: d.value,
        faceBg: d.faceBg,
        edgeColor: d.edgeColor,
        ringColor: d.ringColor,
        textColor: d.textColor
      })
      remaining -= d.value
    }
  }

  // Split into up to two crisp adjacent columns if tall
  if (flat.length <= 6) return [flat]
  const mid = Math.ceil(flat.length / 2)
  return [flat.slice(0, mid), flat.slice(mid)]
})

const chipSize = computed(() => (props.size === 'sm' ? 30 : 38))
const stackStep = computed(() => (props.size === 'sm' ? 4 : 5))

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
            v-for="(chip, idx) in col"
            :key="chip.id"
            class="table-chip-disc absolute left-0 flex items-center justify-center rounded-full"
            :style="{
              width: `${chipSize}px`,
              height: `${chipSize}px`,
              bottom: `${idx * stackStep}px`,
              zIndex: idx + 1,
              background: chip.faceBg,
              border: `2.5px dashed ${chip.ringColor}`,
              boxShadow: `0 3px 0 ${chip.edgeColor}, 0 5px 10px rgba(0,0,0,0.42), inset 0 1px 1px rgba(255,255,255,0.32)`
            }"
          >
            <span
              v-if="idx === col.length - 1"
              class="tabular-nums font-bold leading-none"
              :style="{
                color: chip.textColor,
                fontSize: size === 'sm' ? '9px' : '10px'
              }"
            >
              {{ chip.value }}
            </span>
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
