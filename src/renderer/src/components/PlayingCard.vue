<script setup lang="ts">
import { computed } from 'vue'
import type { Card } from '@shared/types'
import CardFront from './CardFront.vue'
import CardBack from './CardBack.vue'

const props = withDefaults(
  defineProps<{
    card: Card
    compact?: boolean
  }>(),
  {
    compact: false
  }
)

const sizeClass = computed(() =>
  props.compact
    ? 'w-[74px] h-[106px] sm:w-[82px] sm:h-[118px]'
    : 'w-[86px] h-[124px] sm:w-[98px] sm:h-[140px]'
)
</script>

<template>
  <div class="card-scene shrink-0" :class="sizeClass">
    <div class="card-inner" :class="{ 'is-flipped': !card.faceUp }">
      <CardFront :card="card" :compact="compact" />
      <CardBack :compact="compact" />
    </div>
  </div>
</template>
