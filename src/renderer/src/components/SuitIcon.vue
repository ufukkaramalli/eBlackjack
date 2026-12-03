<script setup lang="ts">
import type { Suit } from '@shared/types'
import { SUIT_SVG_PATHS } from './cardLayout'

const props = defineProps<{
  suit: Suit
}>()
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    class="inline-block shrink-0"
  >
    <path :d="SUIT_SVG_PATHS[props.suit]" />
  </svg>
</template>
