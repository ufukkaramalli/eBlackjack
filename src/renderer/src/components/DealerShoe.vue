<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  remaining: number
  total: number
  shuffling?: boolean
}>()

const fillRatio = computed(() => {
  if (props.total <= 0) return 0
  return Math.max(0.08, Math.min(1, props.remaining / props.total))
})

const cardLayerCount = computed(() => Math.max(2, Math.round(fillRatio.value * 8)))
</script>

<template>
  <div
    class="pointer-events-none hidden md:flex flex-col items-end gap-1.5 select-none opacity-90"
    :class="{ 'animate-pulse': shuffling }"
  >
    <!-- Angled smoked-acrylic & walnut casino shoe -->
    <div
      class="relative flex h-14 w-24 items-center justify-end overflow-hidden rounded-xl border border-[#d9b466]/30 bg-gradient-to-br from-[#1b1512]/90 via-[#100d0b]/95 to-black/95 px-2.5 shadow-[0_12px_24px_rgba(0,0,0,0.55)]"
    >
      <!-- Visual card layers inside the shoe -->
      <div class="relative flex items-center" :style="{ width: `${Math.round(fillRatio * 56) + 12}px`, height: '38px' }">
        <div
          v-for="n in cardLayerCount"
          :key="n"
          class="absolute top-0 h-full w-7 rounded-[4px] border border-[#d9b466]/45 bg-[#17243b] shadow"
          :style="{
            right: `${(n - 1) * 5}px`,
            zIndex: cardLayerCount - n + 1
          }"
        >
          <div class="h-full w-full rounded-[3px] card-back-pattern opacity-85" />
        </div>
        <!-- Red casino cut-card edge -->
        <div
          class="absolute top-0.5 bottom-0.5 w-[2px] rounded-full bg-red-500/80 shadow-[0_0_6px_rgba(239,68,68,0.6)]"
          style="left: 10px; z-index: 20"
        />
      </div>

      <!-- Brass corner trim -->
      <div class="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-[#d9b466]/45 to-transparent" />
    </div>

    <div class="flex items-center gap-1.5 pr-1 text-[10px] uppercase tracking-[0.14em] text-white/45">
      <span>Shoe</span>
      <span class="tabular-nums font-semibold text-[#d9b466]/80">{{ remaining }}</span>
    </div>
  </div>
</template>
