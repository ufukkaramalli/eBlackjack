<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@renderer/composables/useI18n'

const { t } = useI18n()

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
    :title="t('shoe.title', { remaining, total })"
  >
    <!-- Smoked-obsidian & brushed-chrome architectural dealer shoe -->
    <div
      class="relative flex h-14 w-24 items-center justify-end overflow-hidden rounded-xl border border-[#c4ccd6]/25 bg-gradient-to-br from-[#161a20]/92 via-[#0d1014]/95 to-[#060709]/98 px-2.5 shadow-[0_12px_24px_rgba(0,0,0,0.58)]"
    >
      <!-- Visual Architectural Chrome card layers inside the shoe -->
      <div class="relative flex items-center" :style="{ width: `${Math.round(fillRatio * 56) + 12}px`, height: '38px' }">
        <div
          v-for="n in cardLayerCount"
          :key="n"
          class="absolute top-0 h-full w-7 rounded-[4px] border border-[#c4ccd6]/40 bg-[#0a0c0f] shadow"
          :class="{ 'shoe-riffle-card': shuffling }"
          :style="{
            right: `${(n - 1) * 5}px`,
            zIndex: cardLayerCount - n + 1,
            animationDelay: shuffling ? `${(n - 1) * 45}ms` : undefined
          }"
        >
          <div class="h-full w-full rounded-[3px] card-back-pattern opacity-90" />
        </div>
        <!-- Urban crimson cut-card edge -->
        <div
          class="absolute top-0.5 bottom-0.5 w-[2px] rounded-full bg-[#d11d3b]/90 shadow-[0_0_6px_rgba(209,29,59,0.65)]"
          style="left: 10px; z-index: 20"
        />
      </div>

      <!-- Brushed chrome bottom accent rail -->
      <div class="absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#c4ccd6]/45 to-transparent" />
    </div>

    <div class="flex items-center gap-1.5 pr-1 text-[10px] uppercase tracking-[0.14em] text-white/45">
      <span>{{ t('shoe.label') }}</span>
      <span class="tabular-nums font-semibold text-[#c4ccd6]/85">{{ remaining }}</span>
    </div>
  </div>
</template>
