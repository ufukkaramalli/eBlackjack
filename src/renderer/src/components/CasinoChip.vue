<script setup lang="ts">
import { computed, useId } from 'vue'
import type { TableTheme } from '@shared/types'
import { formatChipLabel } from '@shared/engine/chips'
import { getChipVisualTokens, TABLE_CHIP_THEME_META } from './chipThemes'

const props = withDefaults(
  defineProps<{
    value: number
    theme?: TableTheme
    size?: number
    showFaceText?: boolean
    thickness?: number
    interactive?: boolean
  }>(),
  {
    theme: 'emerald',
    size: 56,
    showFaceText: true,
    thickness: 0,
    interactive: false
  }
)

const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const bodyGradId = `chip-body-${uid}`
const inlayGradId = `chip-inlay-${uid}`
const rimGradId = `chip-rim-${uid}`
const clipId = `chip-clip-${uid}`
const sheenId = `chip-sheen-${uid}`

const tokens = computed(() => getChipVisualTokens(props.value, props.theme))
const themeMeta = computed(() => TABLE_CHIP_THEME_META[props.theme])
const label = computed(() => formatChipLabel(props.value))

const isLargeChip = computed(() => props.size >= 48)

const labelFontSize = computed(() => {
  const len = label.value.length
  if (isLargeChip.value) {
    if (len >= 5) return 15.5
    if (len === 4) return 17.5
    if (len === 3) return 20.5
    return 23
  }
  if (len >= 5) return 15
  if (len === 4) return 17.5
  if (len === 3) return 21
  return 24
})

const labelY = computed(() => (isLargeChip.value ? 57.5 : 56))

const edgeAngles = computed(() => {
  if (themeMeta.value.pattern === 'classic-bars') {
    return [0, 60, 120, 180, 240, 300]
  }
  return [0, 45, 90, 135, 180, 225, 270, 315]
})

const chipShadow = computed(() => {
  if (props.thickness > 0) {
    return `0 ${props.thickness}px 0 ${tokens.value.edgeSide}, 0 ${props.thickness + 4}px 10px rgba(0, 0, 0, 0.48)`
  }
  return '0 6px 14px rgba(0, 0, 0, 0.48)'
})
</script>

<template>
  <span
    class="relative inline-flex items-center justify-center rounded-full select-none shrink-0"
    :class="interactive ? 'chip-interactive-surface' : ''"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      boxShadow: chipShadow
    }"
  >
    <svg
      viewBox="0 0 100 100"
      class="h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <radialGradient :id="bodyGradId" cx="35%" cy="28%" r="75%">
          <stop offset="0%" :stop-color="tokens.bodyLight" />
          <stop offset="56%" :stop-color="tokens.bodyMain" />
          <stop offset="100%" :stop-color="tokens.bodyDark" />
        </radialGradient>

        <radialGradient :id="inlayGradId" cx="42%" cy="32%" r="72%">
          <stop offset="0%" :stop-color="tokens.inlayInner" />
          <stop offset="100%" :stop-color="tokens.inlayBg" />
        </radialGradient>

        <linearGradient :id="rimGradId" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" :stop-color="themeMeta.metalTrimLight" stop-opacity="0.9" />
          <stop offset="50%" :stop-color="tokens.metallicRim" />
          <stop offset="100%" :stop-color="themeMeta.metalTrimDark" />
        </linearGradient>

        <linearGradient :id="sheenId" x1="18%" y1="4%" x2="72%" y2="62%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.24" />
          <stop offset="55%" stop-color="#ffffff" stop-opacity="0.04" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </linearGradient>

        <clipPath :id="clipId">
          <circle cx="50" cy="50" r="46.5" />
        </clipPath>
      </defs>

      <!-- Clay / ceramic main body -->
      <circle
        cx="50"
        cy="50"
        r="47"
        :fill="`url(#${bodyGradId})`"
        :stroke="`url(#${rimGradId})`"
        stroke-width="2"
      />

      <!-- Edge spots clipped strictly inside the molded rim -->
      <g :clip-path="`url(#${clipId})`">
        <template v-if="themeMeta.pattern === 'classic-bars'">
          <g v-for="angle in edgeAngles" :key="`bar-${angle}`" :transform="`rotate(${angle} 50 50)`">
            <rect x="46.6" y="2.5" width="6.8" height="10.2" rx="0.6" :fill="tokens.spotPrimary" />
            <rect
              x="48.8"
              y="2.5"
              width="2.4"
              height="6.2"
              :fill="tokens.spotSecondary"
              opacity="0.45"
            />
          </g>
        </template>

        <template v-else-if="themeMeta.pattern === 'monte-carlo-notches'">
          <g v-for="angle in edgeAngles" :key="`step-${angle}`" :transform="`rotate(${angle} 50 50)`">
            <rect x="46.1" y="2.5" width="7.8" height="5.2" :fill="tokens.spotPrimary" />
            <rect x="47.8" y="7.7" width="4.4" height="4.4" :fill="tokens.spotSecondary" />
          </g>
        </template>

        <template v-else-if="themeMeta.pattern === 'royal-chevrons'">
          <polygon
            v-for="angle in edgeAngles"
            :key="`chev-${angle}`"
            points="50,2.5 54.4,7.8 50,13.2 45.6,7.8"
            :fill="tokens.spotPrimary"
            :transform="`rotate(${angle} 50 50)`"
          />
        </template>

        <template v-else>
          <g v-for="angle in edgeAngles" :key="`dbl-${angle}`" :transform="`rotate(${angle} 50 50)`">
            <rect x="46.3" y="2.5" width="2.6" height="9.8" :fill="tokens.spotPrimary" />
            <rect x="51.1" y="2.5" width="2.6" height="9.8" :fill="tokens.spotPrimary" />
          </g>
        </template>
      </g>

      <!-- Micro-knurled machined rim on Obsidian VIP tier -->
      <circle
        v-if="themeMeta.knurled"
        cx="50"
        cy="50"
        r="47.4"
        fill="none"
        :stroke="tokens.metallicRim"
        stroke-width="1.35"
        stroke-dasharray="1.35 1.35"
        opacity="0.88"
      />

      <!-- Inner architectural track rings -->
      <circle
        cx="50"
        cy="50"
        r="36.5"
        fill="none"
        :stroke="tokens.accentRing"
        stroke-width="1.25"
        opacity="0.88"
      />
      <circle
        cx="50"
        cy="50"
        r="33.5"
        fill="none"
        :stroke="tokens.accentRing"
        stroke-width="0.6"
        stroke-dasharray="1.8 1.8"
        opacity="0.58"
      />

      <!-- Recessed center inlay medallion -->
      <circle
        cx="50"
        cy="50"
        r="30.5"
        :fill="`url(#${inlayGradId})`"
        :stroke="tokens.accentRing"
        stroke-width="0.95"
      />

      <template v-if="showFaceText">
        <!-- Subtle e21 crest on larger interactive tray chips -->
        <template v-if="isLargeChip">
          <text
            x="50"
            y="34.5"
            text-anchor="middle"
            :fill="tokens.accentRing"
            font-size="5.6"
            font-weight="700"
            letter-spacing="1.2"
            opacity="0.86"
          >
            e21
          </text>
          <line
            x1="40.5"
            y1="37.8"
            x2="59.5"
            y2="37.8"
            :stroke="tokens.accentRing"
            stroke-width="0.55"
            opacity="0.52"
          />
          <polygon
            points="50,67.5 52,69.5 50,71.5 48,69.5"
            :fill="tokens.accentRing"
            opacity="0.65"
          />
        </template>

        <!-- Primary denomination -->
        <text
          x="50"
          :y="labelY"
          text-anchor="middle"
          :fill="tokens.inlayText"
          :font-size="labelFontSize"
          font-weight="700"
          letter-spacing="-0.4"
          class="tabular-nums"
        >
          {{ label }}
        </text>
      </template>

      <!-- Overhead lamp specular crescent -->
      <path
        d="M 10,48 A 40,40 0 0,1 86,32 A 44,34 0 0,0 10,48 Z"
        :fill="`url(#${sheenId})`"
      />
    </svg>
  </span>
</template>
