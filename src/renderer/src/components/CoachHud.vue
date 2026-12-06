<script setup lang="ts">
import { computed, ref } from 'vue'
import { useGameStore } from '@renderer/stores/gameStore'
import { useI18n } from '@renderer/composables/useI18n'

const store = useGameStore()
const { t } = useI18n()
const helpOpen = ref(false)

const showCountingCard = computed(() => store.isCardCountingActive)

function formatSignedInt(val: number): string {
  if (val > 0) return `+${val}`
  return String(val)
}

function formatSignedDecimal(val: number): string {
  const fixed = val.toFixed(1)
  return val > 0 ? `+${fixed}` : fixed
}

const advantageBadge = computed(() => {
  switch (store.hiLo.advantage) {
    case 'player':
      return {
        label: t('counting.advantage.player'),
        classes: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
      }
    case 'house':
      return {
        label: t('counting.advantage.dealer'),
        classes: 'border-red-400/35 bg-red-500/15 text-red-200'
      }
    default:
      return {
        label: t('counting.advantage.neutral'),
        classes: 'border-slate-300/20 bg-white/[0.06] text-slate-200/85'
      }
  }
})
</script>

<template>
  <div
    v-if="store.isCoachActive"
    class="pointer-events-none absolute top-4 left-5 z-20 flex max-w-[285px] flex-col items-start gap-2"
  >
    <!-- Eye-Toggleable Hi-Lo Counting HUD -->
    <div
      v-if="showCountingCard"
      id="hilo-hud"
      class="pointer-events-auto w-full rounded-xl border border-slate-300/20 bg-[#0a0c0f]/80 px-3 py-2 text-xs text-slate-100 shadow-lg backdrop-blur-md"
    >
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <span
            class="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-slate-200"
          >
            {{ t('coach.title') }}
          </span>
          <span
            class="rounded-full border px-2 py-0.5 text-[10px] font-semibold"
            :class="
              store.settings.hideCountValues
                ? 'border-white/15 bg-white/[0.06] text-white/70'
                : advantageBadge.classes
            "
          >
            {{ store.settings.hideCountValues ? t('coach.hiddenBadge') : advantageBadge.label }}
          </span>
        </div>

        <div class="flex items-center gap-1">
          <button
            id="btn-toggle-auto-hints"
            type="button"
            class="flex h-6 w-6 items-center justify-center rounded-md border transition cursor-pointer"
            :class="
              store.settings.showMoveHints
                ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200'
                : 'border-white/10 bg-white/[0.04] text-white/60 hover:border-slate-300/40 hover:bg-white/10 hover:text-white'
            "
            :aria-pressed="store.settings.showMoveHints"
            :title="store.settings.showMoveHints ? t('coach.autoHintsOnTitle') : t('coach.autoHintsOffTitle')"
            :aria-label="store.settings.showMoveHints ? t('coach.autoHintsOnTitle') : t('coach.autoHintsOffTitle')"
            @click="store.toggleAutoHints()"
          >
            <svg
              class="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
              <path d="M9 18h6" />
              <path d="M10 22h4" />
            </svg>
          </button>
          <button
            id="btn-toggle-hilo-help"
            type="button"
            class="flex h-6 w-6 items-center justify-center rounded-md border text-[11px] font-bold transition cursor-pointer"
            :class="
              helpOpen
                ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200'
                : 'border-white/10 bg-white/[0.04] text-white/70 hover:border-slate-300/40 hover:bg-white/10 hover:text-white'
            "
            :title="t('coach.helpTitle')"
            :aria-label="t('coach.helpAria')"
            :aria-expanded="helpOpen"
            @click="helpOpen = !helpOpen"
          >
            ?
          </button>
          <button
            id="btn-toggle-count-mask"
            type="button"
            class="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-white/75 transition hover:border-slate-300/40 hover:bg-white/10 hover:text-white cursor-pointer"
            :title="store.settings.hideCountValues ? t('coach.showCountTitle') : t('coach.hideCountTitle')"
            :aria-label="store.settings.hideCountValues ? t('coach.showCountTitle') : t('coach.hideCountAria')"
            @click="store.toggleHideCountValues()"
          >
            <!-- Eye Open -->
            <svg
              v-if="!store.settings.hideCountValues"
              class="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <!-- Eye Off -->
            <svg
              v-else
              class="h-3.5 w-3.5 text-amber-200"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
              <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
              <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
              <line x1="2" y1="2" x2="22" y2="22" />
            </svg>
          </button>
        </div>
      </div>

      <div class="mt-2 flex items-center justify-between gap-2 tabular-nums text-[11px]">
        <div class="flex items-center gap-2.5">
          <div :title="t('coach.rcTooltip')">
            <span class="text-white/45 cursor-help">{{ t('coach.rcLabel') }}</span>
            <strong class="ml-1 font-bold text-white">
              {{ store.settings.hideCountValues ? '••' : formatSignedInt(store.hiLo.runningCount) }}
            </strong>
          </div>
          <div :title="t('coach.tcTooltip')">
            <span class="text-white/45 cursor-help">{{ t('coach.tcLabel') }}</span>
            <strong
              class="ml-1 font-bold"
              :class="
                store.settings.hideCountValues
                  ? 'text-white'
                  : store.hiLo.trueCount >= 2
                    ? 'text-emerald-300'
                    : store.hiLo.trueCount <= -1
                      ? 'text-red-300'
                      : 'text-white'
              "
            >
              {{ store.settings.hideCountValues ? '•••' : formatSignedDecimal(store.hiLo.trueCount) }}
            </strong>
          </div>
        </div>
        <div class="text-white/60">
          {{ t('coach.decksLeft', { decks: store.hiLo.remainingDecks.toFixed(1) }) }}
        </div>
      </div>

      <div
        v-if="!store.settings.hideCountValues"
        class="mt-1 flex items-center justify-between border-t border-white/10 pt-1 text-[10px] text-white/50"
      >
        <span>{{ t('coach.recommendedBetLabel') }}</span>
        <span class="font-medium text-slate-200">{{ store.hiLo.betMultiplierHint }}</span>
      </div>
    </div>

    <!-- Hi-Lo RC/TC Quick Guide Popover -->
    <Transition name="fade">
      <div
        v-if="showCountingCard && helpOpen"
        id="hilo-help-popover"
        class="pointer-events-auto w-full rounded-xl border border-slate-300/25 bg-[#0a0c0f]/95 p-3 text-[11px] leading-relaxed text-slate-200 shadow-2xl backdrop-blur-md"
      >
        <div class="mb-1.5 flex items-center justify-between">
          <span class="font-semibold text-white">{{ t('coach.guideTitle') }}</span>
          <button
            type="button"
            class="flex h-5 w-5 items-center justify-center rounded text-white/55 transition hover:bg-white/10 hover:text-white cursor-pointer"
            :aria-label="t('coach.guideCloseAria')"
            @click="helpOpen = false"
          >
            ✕
          </button>
        </div>

        <div class="space-y-1.5 text-white/75">
          <div class="flex flex-wrap gap-1 text-[10px]">
            <span class="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-200">2–6: +1</span>
            <span class="rounded bg-white/10 px-1.5 py-0.5 text-white/75">7–9: 0</span>
            <span class="rounded bg-red-500/15 px-1.5 py-0.5 text-red-200">10–A: -1</span>
          </div>
          <p>
            <strong class="text-white">{{ t('coach.guideRcTerm') }}</strong> {{ t('coach.guideRcBody') }}
          </p>
          <p>
            <strong class="text-white">{{ t('coach.guideTcTerm') }}</strong> {{ t('coach.guideTcBody') }}
          </p>
          <div class="border-t border-white/10 pt-1.5 text-[10px] text-white/60">
            <span class="text-emerald-300">TC ≥ +2</span> {{ t('coach.guidePlayerEdge') }} ·
            <span class="text-red-300">TC ≤ -1</span> {{ t('coach.guideDealerEdge') }}
          </div>
        </div>
      </div>
    </Transition>

    <!-- Live Advice / On-Demand Reason Card -->
    <Transition name="fade">
      <div
        v-if="store.currentAdvice && (store.settings.showMoveHints || store.hintPeeked)"
        id="coach-live-advice"
        class="pointer-events-auto w-full rounded-xl border border-emerald-400/35 bg-[#0a1310]/88 px-3 py-2 text-xs text-slate-100 shadow-lg backdrop-blur-md"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <span
              class="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200"
            >
              {{ t('coach.suggestedPrefix') }}
            </span>
            <strong class="text-xs font-bold text-white">{{ store.currentAdvice.label }}</strong>
          </div>
          <button
            type="button"
            class="flex h-5 w-5 items-center justify-center rounded text-white/55 transition hover:bg-white/10 hover:text-white cursor-pointer"
            :aria-label="t('coach.closeAdviceAria')"
            @click="store.settings.showMoveHints ? store.toggleAutoHints() : store.toggleHintPeek()"
          >
            ✕
          </button>
        </div>
        <div class="mt-1 text-[11px] font-medium text-emerald-200/90">
          {{ t('coach.handContext', { dealer: store.currentAdvice.dealerLabel, hand: store.currentAdvice.handLabel }) }}
        </div>
        <p class="mt-0.5 text-[11px] leading-snug text-white/75">
          {{ store.currentAdvice.reason }}
        </p>
      </div>

      <button
        v-else-if="store.currentAdvice"
        id="btn-peek-advice"
        type="button"
        class="pointer-events-auto rounded-lg border border-white/15 bg-[#0a0c0f]/75 px-2.5 py-1 text-[11px] font-medium text-white/75 shadow backdrop-blur-md transition hover:border-emerald-400/40 hover:bg-[#0a1310]/90 hover:text-emerald-100 cursor-pointer"
        @click="store.toggleHintPeek()"
      >
        💡 {{ t('coach.peekAdvice') }}
      </button>
    </Transition>

    <!-- Post-Decision Coach Feedback Toast -->
    <Transition name="fade">
      <div
        v-if="store.coachFeedback"
        id="coach-feedback-toast"
        role="status"
        class="w-full rounded-xl border px-3 py-2 text-xs shadow-xl backdrop-blur-md"
        :class="
          store.coachFeedback.isCorrect
            ? 'border-emerald-400/40 bg-[#081611]/92 text-emerald-100'
            : 'border-amber-400/45 bg-[#171209]/92 text-amber-100'
        "
      >
        <template v-if="store.coachFeedback.isCorrect">
          <div class="flex items-center justify-between gap-2 font-semibold">
            <span>✓ {{ t('coach.correctPrefix') }} {{ store.coachFeedback.chosenLabel }}</span>
            <span class="tabular-nums text-[11px] text-emerald-300">
              {{ t('coach.streak', { streak: store.coachFeedback.streak }) }}
            </span>
          </div>
          <div class="mt-0.5 text-[10px] font-medium text-emerald-200/80">
            {{ t('coach.handContext', { dealer: store.coachFeedback.dealerLabel, hand: store.coachFeedback.handSummary }) }}
          </div>
          <div class="mt-0.5 text-[11px] leading-snug text-white/75">
            {{ store.coachFeedback.reason }}
          </div>
        </template>
        <template v-else>
          <div class="font-semibold text-amber-200">
            ! {{ t('coach.recommendedPrefix') }}
            <span class="text-white underline decoration-amber-300/60 underline-offset-2">
              {{ store.coachFeedback.recommendedLabel }}
            </span>
            <span class="ml-1 font-normal text-white/65">
              {{ t('coach.youChose', { chosen: store.coachFeedback.chosenLabel }) }}
            </span>
          </div>
          <div class="mt-0.5 text-[10px] font-medium text-amber-200/80">
            {{ t('coach.handContext', { dealer: store.coachFeedback.dealerLabel, hand: store.coachFeedback.handSummary }) }}
          </div>
          <div class="mt-0.5 text-[11px] leading-snug text-white/75">
            {{ store.coachFeedback.reason }}
          </div>
        </template>
      </div>
    </Transition>
  </div>
</template>
