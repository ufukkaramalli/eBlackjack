<script setup lang="ts">
import { useId } from 'vue'
import logoMark from '@renderer/assets/logo-mark.png'

withDefaults(
  defineProps<{
    compact?: boolean
  }>(),
  {
    compact: false
  }
)

const strokeGradientId = `arch-chrome-stroke-${useId()}`
</script>

<template>
  <div class="card-face card-face-back p-[3px] sm:p-[4px]">
    <div
      class="card-back-pattern relative flex h-full w-full items-center justify-center overflow-hidden rounded-[6px] border border-[#c4ccd6]/38"
    >
      <!-- Architectural Grid & Specular Lockup vector overlay -->
      <svg
        viewBox="0 0 100 144"
        fill="none"
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient :id="strokeGradientId" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#f4f7fa" stop-opacity="0.88" />
            <stop offset="50%" stop-color="#c4ccd6" stop-opacity="0.58" />
            <stop offset="100%" stop-color="#6d7682" stop-opacity="0.72" />
          </linearGradient>
        </defs>

        <!-- Inner architectural hairline perimeter -->
        <rect
          x="5.5"
          y="5.5"
          width="89"
          height="133"
          rx="2.5"
          :stroke="`url(#${strokeGradientId})`"
          stroke-width="0.9"
          stroke-opacity="0.65"
        />

        <!-- 45-degree corner chamfer registration ticks -->
        <path d="M9 17 L17 9" stroke="#f4f7fa" stroke-width="1.15" stroke-opacity="0.82" />
        <path d="M83 9 L91 17" stroke="#f4f7fa" stroke-width="1.15" stroke-opacity="0.82" />
        <path d="M9 127 L17 135" stroke="#f4f7fa" stroke-width="1.15" stroke-opacity="0.82" />
        <path d="M83 135 L91 127" stroke="#f4f7fa" stroke-width="1.15" stroke-opacity="0.82" />

        <!-- Cardinal axis alignment ticks -->
        <line x1="50" y1="9" x2="50" y2="17" stroke="#c4ccd6" stroke-width="0.9" stroke-opacity="0.68" />
        <line x1="50" y1="127" x2="50" y2="135" stroke="#c4ccd6" stroke-width="0.9" stroke-opacity="0.68" />
        <line x1="9" y1="72" x2="15" y2="72" stroke="#c4ccd6" stroke-width="0.9" stroke-opacity="0.58" />
        <line x1="85" y1="72" x2="91" y2="72" stroke="#c4ccd6" stroke-width="0.9" stroke-opacity="0.58" />

        <!-- Subtle symmetrical horizontal spec bars -->
        <line x1="34" y1="22" x2="66" y2="22" stroke="#c4ccd6" stroke-width="0.7" stroke-opacity="0.35" />
        <line x1="34" y1="122" x2="66" y2="122" stroke="#c4ccd6" stroke-width="0.7" stroke-opacity="0.35" />

        <!-- Outer nested architectural diamond -->
        <polygon
          points="50,35 84,72 50,109 16,72"
          :stroke="`url(#${strokeGradientId})`"
          stroke-width="0.85"
          stroke-opacity="0.52"
        />

        <!-- Inner brushed-chrome diamond housing the E21 lockup -->
        <polygon
          points="50,43 77,72 50,101 23,72"
          fill="#0a0c0f"
          fill-opacity="0.86"
          :stroke="`url(#${strokeGradientId})`"
          stroke-width="1.1"
          stroke-opacity="0.85"
        />
      </svg>

      <!-- Shipped eBlackjack architectural brushed-chrome logo mark -->
      <img
        :src="logoMark"
        alt=""
        aria-hidden="true"
        draggable="false"
        class="relative z-10 select-none object-contain drop-shadow-[0_1px_4px_rgba(244,247,250,0.2)]"
        :class="compact ? 'w-[34px] sm:w-[38px]' : 'w-[42px] sm:w-[48px]'"
      />
    </div>
  </div>
</template>
