<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '@renderer/stores/gameStore'
import { useI18n } from '@renderer/composables/useI18n'
import type { HandOutcome } from '@shared/types'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const store = useGameStore()
const { t } = useI18n()

const chartGeometry = computed(() => {
  const series = store.bankrollSeries
  if (series.length < 2) return null

  const width = 320
  const height = 72
  const padX = 6
  const padY = 8
  const minVal = Math.min(...series)
  const maxVal = Math.max(...series)
  const span = Math.max(1, maxVal - minVal)

  const coords = series.map((val, idx) => {
    const x = padX + (idx / (series.length - 1)) * (width - padX * 2)
    const y = padY + (1 - (val - minVal) / span) * (height - padY * 2)
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) }
  })

  const linePoints = coords.map((p) => `${p.x},${p.y}`).join(' ')
  const areaPoints = `${coords[0].x},${height} ${linePoints} ${coords[coords.length - 1].x},${height}`
  const isUp = series[series.length - 1] >= series[0]

  return {
    linePoints,
    areaPoints,
    startVal: series[0],
    endVal: series[series.length - 1],
    minVal,
    maxVal,
    lastPoint: coords[coords.length - 1],
    isUp
  }
})

const mistakeCategories = computed(() => {
  const m = store.stats.strategy.mistakesByCategory
  return [
    { key: 'hard', label: t('coach.category.hard'), count: m.hard },
    { key: 'soft', label: t('coach.category.soft'), count: m.soft },
    { key: 'pair', label: t('coach.category.pair'), count: m.pair },
    { key: 'insurance', label: t('coach.category.insurance'), count: m.insurance }
  ]
})

function formatSignedCurrency(val: number): string {
  if (val > 0) return `+$${val.toLocaleString('en-US')}`
  if (val < 0) return `-$${Math.abs(val).toLocaleString('en-US')}`
  return '$0'
}

function outcomeLabel(o: HandOutcome): string {
  switch (o) {
    case 'blackjack':
      return t('stats.outcomeShort.bj')
    case 'win':
      return t('stats.outcomeShort.win')
    case 'push':
      return t('stats.outcomeShort.push')
    case 'bust':
      return t('stats.outcomeShort.bust')
    case 'lose':
      return t('stats.outcomeShort.lose')
    default:
      return '-'
  }
}

function outcomeClass(o: HandOutcome): string {
  if (o === 'blackjack') return 'bg-[#d9b466]/20 text-[#f0d28c]'
  if (o === 'win') return 'bg-emerald-500/20 text-emerald-300'
  if (o === 'push') return 'bg-white/10 text-white/80'
  return 'bg-red-500/20 text-red-300'
}
</script>

<template>
  <Transition name="fade">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      @click.self="emit('close')"
    >
      <div class="modal-panel w-full max-w-xl max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl p-6 text-white">
        <div class="mb-5 flex items-center justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 class="font-casino text-xl font-bold text-[#f7f2e7]">{{ t('stats.title') }}</h2>
            <p class="text-xs text-white/55">{{ t('stats.subtitle') }}</p>
          </div>
          <button
            id="btn-close-stats"
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/70 transition hover:bg-white/10 hover:text-white cursor-pointer"
            :aria-label="t('stats.close')"
            @click="emit('close')"
          >
            ✕
          </button>
        </div>

        <!-- Key Metrics -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div class="text-[11px] text-white/55">{{ t('stats.winRate') }}</div>
            <div class="tabular-nums mt-1 text-xl font-bold text-[#f0d28c]">
              %{{ store.winRate }}
            </div>
          </div>

          <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div class="text-[11px] text-white/55">{{ t('stats.netProfit') }}</div>
            <div
              class="tabular-nums mt-1 text-xl font-bold"
              :class="
                store.stats.netProfit > 0
                  ? 'text-emerald-400'
                  : store.stats.netProfit < 0
                    ? 'text-red-400'
                    : 'text-white'
              "
            >
              {{ formatSignedCurrency(store.stats.netProfit) }}
            </div>
          </div>

          <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div class="text-[11px] text-white/55">{{ t('stats.blackjacks') }}</div>
            <div class="tabular-nums mt-1 text-xl font-bold text-white">
              {{ store.stats.blackjacks }}
            </div>
          </div>

          <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div class="text-[11px] text-white/55">{{ t('stats.bestStreak') }}</div>
            <div class="tabular-nums mt-1 text-xl font-bold text-white">
              {{ store.stats.bestStreak }}
            </div>
          </div>
        </div>

        <!-- Secondary counters -->
        <div
          class="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-4 py-2.5 text-xs text-white/75"
        >
          <span>{{ t('stats.handsPlayedLabel') }} <strong class="tabular-nums text-white">{{ store.stats.handsPlayed }}</strong></span>
          <span>{{ t('stats.wins') }}: <strong class="tabular-nums text-emerald-400">{{ store.stats.wins }}</strong></span>
          <span>{{ t('stats.pushes') }}: <strong class="tabular-nums text-stone-200">{{ store.stats.pushes }}</strong></span>
          <span>{{ t('stats.losses') }}: <strong class="tabular-nums text-red-400">{{ store.stats.losses }}</strong></span>
          <span>
            {{ t('stats.biggestWin') }}:
            <strong class="tabular-nums text-[#f0d28c]">
              ${{ store.stats.biggestWin.toLocaleString('en-US') }}
            </strong>
          </span>
        </div>

        <!-- Strategy Coach Performance -->
        <div class="mb-5 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
          <div class="mb-2.5 flex items-center justify-between gap-2">
            <div>
              <h3 class="text-xs font-semibold uppercase tracking-wider text-white/70">
                {{ t('stats.strategyTitle') }}
              </h3>
              <p class="text-[11px] text-white/45">{{ t('stats.strategySubtitle') }}</p>
            </div>
            <div class="flex items-center gap-3 tabular-nums">
              <div class="text-right">
                <div class="text-[10px] uppercase tracking-wider text-white/45">{{ t('stats.bestStreak') }}</div>
                <div class="text-xs font-bold text-white">{{ store.stats.strategy.bestStreak }}</div>
              </div>
              <div class="text-right">
                <div class="text-[10px] uppercase tracking-wider text-white/45">{{ t('stats.strategyAccuracy') }}</div>
                <div
                  class="text-base font-bold"
                  :class="
                    store.strategyAccuracy === null
                      ? 'text-white/55'
                      : store.strategyAccuracy >= 85
                        ? 'text-emerald-300'
                        : store.strategyAccuracy >= 65
                          ? 'text-amber-200'
                          : 'text-red-300'
                  "
                >
                  {{ store.strategyAccuracy === null ? '—' : `%${store.strategyAccuracy}` }}
                </div>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11px]">
            <span class="tabular-nums text-white/60">
              {{ t('stats.decisionsLabel') }}
              <strong class="text-white">
                {{ store.stats.strategy.correct }}/{{ store.stats.strategy.decisions }}
              </strong>
            </span>
            <div class="flex flex-wrap items-center gap-1.5">
              <span
                v-for="cat in mistakeCategories"
                :key="cat.key"
                class="tabular-nums rounded-md border px-2 py-0.5 text-[10px] font-medium"
                :class="
                  cat.count > 0
                    ? 'border-amber-400/35 bg-amber-500/12 text-amber-200'
                    : 'border-white/10 bg-white/[0.02] text-white/45'
                "
              >
                {{ t('stats.categoryMistake', { label: cat.label, count: cat.count }) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Bankroll Sparkline Chart -->
        <div
          v-if="chartGeometry"
          class="mb-5 rounded-xl border border-white/10 bg-white/[0.03] p-3.5"
        >
          <div class="mb-2 flex items-center justify-between text-xs">
            <span class="font-semibold uppercase tracking-wider text-white/65">{{ t('stats.bankrollHistory') }}</span>
            <span class="tabular-nums text-[11px] text-white/60">
              ${{ chartGeometry.startVal.toLocaleString('en-US') }} →
              <strong :class="chartGeometry.isUp ? 'text-emerald-300' : 'text-red-300'">
                ${{ chartGeometry.endVal.toLocaleString('en-US') }}
              </strong>
            </span>
          </div>
          <svg viewBox="0 0 320 72" class="h-16 w-full overflow-visible" :aria-label="t('stats.chartAria')">
            <defs>
              <linearGradient id="bankroll-area-grad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  :stop-color="chartGeometry.isUp ? '#34d399' : '#f87171'"
                  stop-opacity="0.32"
                />
                <stop
                  offset="100%"
                  :stop-color="chartGeometry.isUp ? '#34d399' : '#f87171'"
                  stop-opacity="0"
                />
              </linearGradient>
            </defs>
            <polygon :points="chartGeometry.areaPoints" fill="url(#bankroll-area-grad)" />
            <polyline
              :points="chartGeometry.linePoints"
              fill="none"
              :stroke="chartGeometry.isUp ? '#34d399' : '#f87171'"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <circle
              :cx="chartGeometry.lastPoint.x"
              :cy="chartGeometry.lastPoint.y"
              r="3"
              :fill="chartGeometry.isUp ? '#6ee7b7' : '#fca5a5'"
            />
          </svg>
        </div>

        <!-- Recent History -->
        <div class="mb-5">
          <div class="mb-2 flex items-center justify-between">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-white/60">
              {{ t('stats.recentRounds') }}
            </h3>
            <span class="text-[11px] text-white/40">{{ t('stats.historyLimitNote') }}</span>
          </div>

          <div
            v-if="store.stats.history.length === 0"
            class="rounded-xl border border-dashed border-white/10 py-6 text-center text-xs text-white/45"
          >
            {{ t('stats.noRounds') }}
          </div>

          <div v-else class="max-h-48 space-y-1.5 overflow-y-auto pr-1">
            <div
              v-for="item in store.stats.history"
              :key="item.id"
              class="flex items-center justify-between rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs"
            >
              <div class="flex flex-wrap items-center gap-1.5">
                <span
                  v-for="(outcome, i) in item.outcomes"
                  :key="i"
                  class="rounded px-1.5 py-0.5 text-[11px] font-semibold"
                  :class="outcomeClass(outcome)"
                >
                  {{ outcomeLabel(outcome) }}
                </span>
                <span class="ml-1 text-white/45">{{ t('stats.dealerTotal', { total: item.dealerTotal }) }}</span>
              </div>

              <div class="flex items-center gap-3 tabular-nums">
                <span class="text-white/50">{{ t('stats.betAmount', { amount: item.totalBet }) }}</span>
                <span
                  class="font-semibold min-w-[64px] text-right"
                  :class="
                    item.net > 0
                      ? 'text-emerald-400'
                      : item.net < 0
                        ? 'text-red-400'
                        : 'text-white/70'
                  "
                >
                  {{ formatSignedCurrency(item.net) }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="flex items-center justify-between border-t border-white/10 pt-3.5">
          <button
            id="btn-reset-stats"
            type="button"
            class="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20 cursor-pointer"
            @click="store.resetStats()"
          >
            {{ t('stats.reset') }}
          </button>

          <button
            type="button"
            class="rounded-lg bg-white/10 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 cursor-pointer"
            @click="emit('close')"
          >
            {{ t('stats.close') }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
