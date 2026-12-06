<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { BADGE_DEFINITIONS } from '@shared/engine/challenges'
import { LOUNGE_ORDER, LOUNGES } from '@shared/engine/lounges'
import {
  computeOutcomeDistribution,
  computeRoiPercent,
  computeStrategyGrade,
  filterHistoryItems,
  findWeakestMistakeCategory,
  type HistoryFilter,
  type MistakeCategoryKey,
  type StrategyGrade
} from '@shared/engine/statsAnalytics'
import type { HandOutcome, LoungeId, TableTheme } from '@shared/types'
import { useGameStore } from '@renderer/stores/gameStore'
import { useI18n } from '@renderer/composables/useI18n'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const store = useGameStore()
const { t } = useI18n()

const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const chartGradId = `bankroll-area-${uid}`

const activeTab = ref<'overview' | 'strategy' | 'history'>('overview')
const historyFilter = ref<HistoryFilter>('all')
const hoveredChartIndex = ref<number | null>(null)
const confirmingReset = ref(false)
let resetConfirmTimer: ReturnType<typeof setTimeout> | null = null

function clearResetTimer(): void {
  if (resetConfirmTimer) {
    clearTimeout(resetConfirmTimer)
    resetConfirmTimer = null
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      confirmingReset.value = false
      hoveredChartIndex.value = null
      clearResetTimer()
    }
  }
)

onBeforeUnmount(() => {
  clearResetTimer()
})

function handleResetClick(): void {
  if (!confirmingReset.value) {
    confirmingReset.value = true
    clearResetTimer()
    resetConfirmTimer = setTimeout(() => {
      confirmingReset.value = false
      resetConfirmTimer = null
    }, 4000)
    return
  }
  clearResetTimer()
  confirmingReset.value = false
  store.resetStats()
}

const THEME_SWATCH: Record<TableTheme, string> = {
  emerald: 'bg-[#165239]',
  midnight: 'bg-[#17314a]',
  burgundy: 'bg-[#5d1924]',
  obsidian: 'bg-[#161a20]'
}

const roiPercent = computed(() =>
  computeRoiPercent(store.stats.netProfit, store.stats.totalWagered)
)

const peakBankroll = computed(() =>
  Math.max(store.stats.peakBankroll ?? 0, store.round.bankroll)
)

const activeStreakLabel = computed(() => {
  const s = store.stats.currentStreak
  return s > 0 ? `+${s}` : String(s)
})

const outcomeDist = computed(() => computeOutcomeDistribution(store.stats))

interface ChartPoint {
  x: number
  y: number
  value: number
  delta: number
}

const chartGeometry = computed(() => {
  const series = store.bankrollSeries
  if (series.length < 2) return null

  const width = 360
  const height = 88
  const padX = 8
  const padY = 10
  const minVal = Math.min(...series)
  const maxVal = Math.max(...series)
  const span = Math.max(1, maxVal - minVal)

  const coords: ChartPoint[] = series.map((val, idx) => {
    const x = padX + (idx / (series.length - 1)) * (width - padX * 2)
    const y = padY + (1 - (val - minVal) / span) * (height - padY * 2)
    return {
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
      value: val,
      delta: idx === 0 ? 0 : val - series[idx - 1]
    }
  })

  const linePoints = coords.map((p) => `${p.x},${p.y}`).join(' ')
  const areaPoints = `${coords[0].x},${height} ${linePoints} ${coords[coords.length - 1].x},${height}`
  const isUp = series[series.length - 1] >= series[0]
  const baselineY = coords[0].y
  const stepWidth = (width - padX * 2) / Math.max(1, series.length - 1)

  return {
    width,
    height,
    coords,
    linePoints,
    areaPoints,
    baselineY,
    stepWidth,
    startVal: series[0],
    endVal: series[series.length - 1],
    minVal,
    maxVal,
    lastPoint: coords[coords.length - 1],
    isUp
  }
})

const activeChartPoint = computed<ChartPoint | null>(() => {
  const geom = chartGeometry.value
  if (!geom || hoveredChartIndex.value === null) return null
  return geom.coords[hoveredChartIndex.value] ?? null
})

const loungeRows = computed(() => {
  const byLounge = store.stats.byLounge ?? {}
  return LOUNGE_ORDER.map((id) => {
    const summary = byLounge[id]
    if (!summary || summary.hands <= 0) return null
    const def = LOUNGES[id]
    const winRate = Math.round((summary.wins / summary.hands) * 100)
    return {
      id,
      name: t(def.nameKey),
      swatch: THEME_SWATCH[def.recommendedTheme],
      hands: summary.hands,
      winRate,
      net: summary.net
    }
  }).filter((row): row is NonNullable<typeof row> => row !== null)
})

// Strategy ring metrics
const RING_RADIUS = 40
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

const strategyRingOffset = computed(() => {
  const pct = store.strategyAccuracy ?? 0
  return RING_CIRCUMFERENCE * (1 - pct / 100)
})

const strategyGrade = computed<StrategyGrade | null>(() =>
  computeStrategyGrade(store.strategyAccuracy, store.stats.strategy.decisions)
)

const gradeBadgeClass = computed(() => {
  switch (strategyGrade.value) {
    case 'S':
      return 'border-[#d9b466]/65 bg-[#d9b466]/20 text-[#f5dea4]'
    case 'A':
      return 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200'
    case 'B':
      return 'border-sky-400/50 bg-sky-500/15 text-sky-200'
    case 'C':
      return 'border-amber-400/50 bg-amber-500/15 text-amber-200'
    case 'D':
      return 'border-red-400/50 bg-red-500/15 text-red-200'
    default:
      return 'border-white/15 bg-white/[0.05] text-white/60'
  }
})

const mistakeCategories = computed(() => {
  const m = store.stats.strategy.mistakesByCategory
  const rows: { key: MistakeCategoryKey; label: string; count: number }[] = [
    { key: 'hard', label: t('coach.category.hard'), count: m.hard },
    { key: 'soft', label: t('coach.category.soft'), count: m.soft },
    { key: 'pair', label: t('coach.category.pair'), count: m.pair },
    { key: 'insurance', label: t('coach.category.insurance'), count: m.insurance }
  ]
  const maxCount = Math.max(1, ...rows.map((r) => r.count))
  return rows.map((r) => ({
    ...r,
    pct: r.count === 0 ? 0 : Math.max(8, Math.round((r.count / maxCount) * 100))
  }))
})

const weakestCategory = computed<MistakeCategoryKey | null>(() =>
  findWeakestMistakeCategory(store.stats.strategy.mistakesByCategory)
)

const weakestCategoryLabel = computed(() =>
  weakestCategory.value ? t(`coach.category.${weakestCategory.value}`) : ''
)

const historyFilters = computed<{ id: HistoryFilter; label: string; count: number }[]>(() => [
  { id: 'all', label: t('stats.filterAll'), count: store.stats.history.length },
  {
    id: 'win',
    label: t('stats.filterWins'),
    count: filterHistoryItems(store.stats.history, 'win').length
  },
  {
    id: 'loss',
    label: t('stats.filterLosses'),
    count: filterHistoryItems(store.stats.history, 'loss').length
  },
  {
    id: 'blackjack',
    label: t('stats.filterBlackjack'),
    count: filterHistoryItems(store.stats.history, 'blackjack').length
  }
])

const filteredHistory = computed(() =>
  filterHistoryItems(store.stats.history, historyFilter.value)
)

function getLoungeChipMeta(id?: LoungeId): { name: string; swatch: string } | null {
  if (!id) return null
  const def = LOUNGES[id]
  if (!def) return null
  return {
    name: t(def.nameKey),
    swatch: THEME_SWATCH[def.recommendedTheme]
  }
}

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
      <div class="modal-panel w-full max-w-2xl max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl p-6 text-white">
        <!-- Header -->
        <div class="mb-4 flex items-center justify-between border-b border-white/10 pb-3.5">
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

        <!-- Tab Navigation -->
        <div class="mb-5 grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-black/30 p-1">
          <button
            id="stats-tab-overview"
            type="button"
            class="rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer"
            :class="
              activeTab === 'overview'
                ? 'bg-[#d9b466]/20 text-[#f7e7ba] border border-[#d9b466]/45 shadow-sm'
                : 'text-white/65 hover:text-white border border-transparent'
            "
            @click="activeTab = 'overview'"
          >
            {{ t('stats.tabOverview') }}
          </button>
          <button
            id="stats-tab-strategy"
            type="button"
            class="rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer"
            :class="
              activeTab === 'strategy'
                ? 'bg-[#d9b466]/20 text-[#f7e7ba] border border-[#d9b466]/45 shadow-sm'
                : 'text-white/65 hover:text-white border border-transparent'
            "
            @click="activeTab = 'strategy'"
          >
            {{ t('stats.tabStrategy') }}
          </button>
          <button
            id="stats-tab-history"
            type="button"
            class="rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer"
            :class="
              activeTab === 'history'
                ? 'bg-[#d9b466]/20 text-[#f7e7ba] border border-[#d9b466]/45 shadow-sm'
                : 'text-white/65 hover:text-white border border-transparent'
            "
            @click="activeTab = 'history'"
          >
            {{ t('stats.tabHistory') }}
          </button>
        </div>

        <!-- TAB 1: OVERVIEW -->
        <div v-if="activeTab === 'overview'" class="space-y-4">
          <!-- Key Metrics -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div class="text-[11px] text-white/55">{{ t('stats.winRate') }}</div>
              <div class="tabular-nums mt-1 text-xl font-bold text-[#f0d28c]">
                %{{ store.winRate }}
              </div>
              <div class="mt-0.5 tabular-nums text-[10px] text-white/45">
                {{ store.stats.handsPlayed }} {{ t('stats.handsPlayed') }}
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
              <div v-if="roiPercent !== null" class="mt-0.5 tabular-nums text-[10px] text-white/45">
                {{ t('stats.roiLabel', { roi: roiPercent }) }}
              </div>
            </div>

            <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div class="text-[11px] text-white/55">{{ t('stats.peakBankroll') }}</div>
              <div class="tabular-nums mt-1 text-xl font-bold text-white">
                ${{ peakBankroll.toLocaleString('en-US') }}
              </div>
              <div class="mt-0.5 tabular-nums text-[10px] text-white/45">
                {{ t('stats.biggestWin') }}: ${{ store.stats.biggestWin.toLocaleString('en-US') }}
              </div>
            </div>

            <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div class="text-[11px] text-white/55">{{ t('stats.bestStreak') }}</div>
              <div class="tabular-nums mt-1 text-xl font-bold text-white">
                {{ store.stats.bestStreak }}
              </div>
              <div
                class="mt-0.5 tabular-nums text-[10px]"
                :class="
                  store.stats.currentStreak > 0
                    ? 'text-emerald-300'
                    : store.stats.currentStreak < 0
                      ? 'text-red-300'
                      : 'text-white/45'
                "
              >
                {{ t('stats.currentStreakLabel', { streak: activeStreakLabel }) }}
              </div>
            </div>
          </div>

          <!-- Outcome Distribution Stacked Bar -->
          <div class="rounded-xl border border-white/10 bg-black/25 px-4 py-3">
            <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-semibold uppercase tracking-wider text-white/65">
                {{ t('stats.outcomeDistribution') }}
              </span>
              <div class="flex flex-wrap items-center gap-3 text-[11px] tabular-nums text-white/75">
                <span class="flex items-center gap-1">
                  <span class="h-2 w-2 rounded-full bg-[#d9b466]" />
                  {{ t('stats.blackjacks') }}: <strong class="text-[#f0d28c]">{{ outcomeDist.blackjacks }}</strong>
                </span>
                <span class="flex items-center gap-1">
                  <span class="h-2 w-2 rounded-full bg-emerald-400" />
                  {{ t('stats.wins') }}: <strong class="text-emerald-300">{{ outcomeDist.regularWins }}</strong>
                </span>
                <span class="flex items-center gap-1">
                  <span class="h-2 w-2 rounded-full bg-stone-300" />
                  {{ t('stats.pushes') }}: <strong class="text-stone-200">{{ outcomeDist.pushes }}</strong>
                </span>
                <span class="flex items-center gap-1">
                  <span class="h-2 w-2 rounded-full bg-red-400" />
                  {{ t('stats.losses') }}: <strong class="text-red-300">{{ outcomeDist.losses }}</strong>
                </span>
              </div>
            </div>

            <div class="flex h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                v-if="outcomeDist.bjPct > 0"
                class="h-full bg-[#d9b466] transition-all duration-300"
                :style="{ width: `${outcomeDist.bjPct}%` }"
              />
              <div
                v-if="outcomeDist.winPct > 0"
                class="h-full bg-emerald-500 transition-all duration-300"
                :style="{ width: `${outcomeDist.winPct}%` }"
              />
              <div
                v-if="outcomeDist.pushPct > 0"
                class="h-full bg-stone-300/75 transition-all duration-300"
                :style="{ width: `${outcomeDist.pushPct}%` }"
              />
              <div
                v-if="outcomeDist.lossPct > 0"
                class="h-full bg-red-500/85 transition-all duration-300"
                :style="{ width: `${outcomeDist.lossPct}%` }"
              />
            </div>
          </div>

          <!-- Interactive Bankroll Sparkline Chart -->
          <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <div class="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="font-semibold uppercase tracking-wider text-white/65">
                {{ t('stats.bankrollHistory') }}
              </span>

              <div v-if="chartGeometry" class="tabular-nums text-[11px] text-white/70">
                <template v-if="activeChartPoint !== null && hoveredChartIndex !== null">
                  <span class="text-white/50">
                    {{ t('stats.chartHandIndex', { index: hoveredChartIndex }) }} ·
                  </span>
                  <strong class="text-[#f7e7ba]">
                    ${{ activeChartPoint.value.toLocaleString('en-US') }}
                  </strong>
                  <span
                    v-if="hoveredChartIndex > 0"
                    class="ml-1.5 font-semibold"
                    :class="activeChartPoint.delta >= 0 ? 'text-emerald-300' : 'text-red-300'"
                  >
                    ({{ formatSignedCurrency(activeChartPoint.delta) }})
                  </span>
                </template>
                <template v-else>
                  ${{ chartGeometry.startVal.toLocaleString('en-US') }} →
                  <strong :class="chartGeometry.isUp ? 'text-emerald-300' : 'text-red-300'">
                    ${{ chartGeometry.endVal.toLocaleString('en-US') }}
                  </strong>
                </template>
              </div>
            </div>

            <template v-if="chartGeometry">
              <svg
                :viewBox="`0 0 ${chartGeometry.width} ${chartGeometry.height}`"
                class="h-20 w-full overflow-visible"
                :aria-label="t('stats.chartAria')"
                @mouseleave="hoveredChartIndex = null"
              >
                <defs>
                  <linearGradient :id="chartGradId" x1="0" y1="0" x2="0" y2="1">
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

                <!-- Starting Bankroll Baseline -->
                <line
                  x1="8"
                  :y1="chartGeometry.baselineY"
                  :x2="chartGeometry.width - 8"
                  :y2="chartGeometry.baselineY"
                  stroke="rgba(255,255,255,0.16)"
                  stroke-width="1"
                  stroke-dasharray="3 3"
                />

                <polygon :points="chartGeometry.areaPoints" :fill="`url(#${chartGradId})`" />
                <polyline
                  :points="chartGeometry.linePoints"
                  fill="none"
                  :stroke="chartGeometry.isUp ? '#34d399' : '#f87171'"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />

                <!-- Hover guide line + marker -->
                <template v-if="activeChartPoint">
                  <line
                    :x1="activeChartPoint.x"
                    y1="4"
                    :x2="activeChartPoint.x"
                    :y2="chartGeometry.height - 4"
                    stroke="rgba(240, 210, 140, 0.45)"
                    stroke-width="1"
                    stroke-dasharray="2 2"
                  />
                  <circle
                    :cx="activeChartPoint.x"
                    :cy="activeChartPoint.y"
                    r="4.5"
                    fill="#f5dea4"
                    stroke="#0d1015"
                    stroke-width="1.5"
                  />
                </template>
                <circle
                  v-else
                  :cx="chartGeometry.lastPoint.x"
                  :cy="chartGeometry.lastPoint.y"
                  r="3.2"
                  :fill="chartGeometry.isUp ? '#6ee7b7' : '#fca5a5'"
                />

                <!-- Invisible hover hit columns -->
                <rect
                  v-for="(pt, idx) in chartGeometry.coords"
                  :key="idx"
                  :x="pt.x - chartGeometry.stepWidth / 2"
                  y="0"
                  :width="Math.max(8, chartGeometry.stepWidth)"
                  :height="chartGeometry.height"
                  fill="transparent"
                  class="cursor-crosshair"
                  @mouseenter="hoveredChartIndex = idx"
                />
              </svg>

              <div class="mt-1.5 flex items-center justify-between text-[10px] tabular-nums text-white/45">
                <span>{{ t('stats.chartBaseline', { amount: chartGeometry.startVal.toLocaleString('en-US') }) }}</span>
                <div class="flex items-center gap-3">
                  <span>{{ t('stats.chartMin', { amount: chartGeometry.minVal.toLocaleString('en-US') }) }}</span>
                  <span class="text-[#f0d28c]/85">
                    {{ t('stats.chartPeak', { amount: chartGeometry.maxVal.toLocaleString('en-US') }) }}
                  </span>
                </div>
              </div>
            </template>

            <p v-else class="py-4 text-center text-xs text-white/45">
              {{ t('stats.noHistory') }}
            </p>
          </div>

          <!-- Side Bets, Collection & Lounge Breakdown -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2.5">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-white/65">
                {{ t('stats.sideBetsTitle') }} &amp; {{ t('stats.collectionTitle') }}
              </h3>
              <div class="grid grid-cols-3 gap-2 text-center rounded-lg bg-black/25 p-2">
                <div>
                  <div class="text-[10px] text-white/45">{{ t('stats.sideBetWinsLabel') }}</div>
                  <div class="tabular-nums text-sm font-bold text-emerald-300">
                    {{ store.stats.sideBetWins }}
                  </div>
                </div>
                <div>
                  <div class="text-[10px] text-white/45">{{ t('stats.sideBetTopMultLabel') }}</div>
                  <div class="tabular-nums text-sm font-bold text-[#f0d28c]">
                    {{ store.stats.biggestSideBetMultiplier > 0 ? `${store.stats.biggestSideBetMultiplier}:1` : '—' }}
                  </div>
                </div>
                <div>
                  <div class="text-[10px] text-white/45">{{ t('stats.sideBetBestWinLabel') }}</div>
                  <div class="tabular-nums text-sm font-bold text-white">
                    ${{ store.stats.biggestSideBetWin.toLocaleString('en-US') }}
                  </div>
                </div>
              </div>

              <div class="flex items-center justify-between text-xs text-white/70 pt-0.5">
                <span>
                  {{ t('stats.loungesProgress') }}:
                  <strong class="tabular-nums text-[#f0d28c]">
                    {{ store.unlockedLounges.length }}/{{ LOUNGE_ORDER.length }}
                  </strong>
                </span>
                <span>
                  {{ t('stats.badgesProgress') }}:
                  <strong class="tabular-nums text-emerald-300">
                    {{ store.stats.unlockedBadges.length }}/{{ BADGE_DEFINITIONS.length }}
                  </strong>
                </span>
              </div>
            </div>

            <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
              <h3 class="mb-2 text-xs font-semibold uppercase tracking-wider text-white/65">
                {{ t('stats.byLoungeTitle') }}
              </h3>

              <div v-if="loungeRows.length === 0" class="py-3 text-center text-[11px] text-white/45">
                {{ t('stats.byLoungeEmpty') }}
              </div>

              <div v-else class="space-y-1.5">
                <div
                  v-for="row in loungeRows"
                  :key="row.id"
                  class="flex items-center justify-between rounded-lg bg-black/25 px-2.5 py-1.5 text-xs"
                >
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="h-2.5 w-2.5 rounded-full border border-white/30 shrink-0" :class="row.swatch" />
                    <div class="truncate">
                      <span class="font-medium text-white/90">{{ row.name }}</span>
                      <span class="ml-1.5 tabular-nums text-[10px] text-white/45">
                        {{ t('stats.byLoungeHands', { hands: row.hands, winRate: row.winRate }) }}
                      </span>
                    </div>
                  </div>
                  <span
                    class="tabular-nums font-semibold shrink-0 ml-2"
                    :class="row.net > 0 ? 'text-emerald-300' : row.net < 0 ? 'text-red-300' : 'text-white/70'"
                  >
                    {{ formatSignedCurrency(row.net) }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 2: STRATEGY ANALYTICS -->
        <div v-else-if="activeTab === 'strategy'" class="space-y-4">
          <div class="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div class="flex flex-col sm:flex-row items-center gap-5">
              <!-- Circular SVG Accuracy Ring -->
              <div class="relative flex h-28 w-28 shrink-0 items-center justify-center">
                <svg viewBox="0 0 100 100" class="h-full w-full -rotate-90" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    :r="RING_RADIUS"
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    stroke-width="8"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    :r="RING_RADIUS"
                    fill="none"
                    :stroke="
                      store.strategyAccuracy === null
                        ? 'rgba(255,255,255,0.2)'
                        : store.strategyAccuracy >= 85
                          ? '#34d399'
                          : store.strategyAccuracy >= 65
                            ? '#fbbf24'
                            : '#f87171'
                    "
                    stroke-width="8"
                    stroke-linecap="round"
                    :stroke-dasharray="RING_CIRCUMFERENCE"
                    :stroke-dashoffset="strategyRingOffset"
                    class="transition-all duration-500 ease-out"
                  />
                </svg>
                <div class="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                  <span class="text-xl font-bold text-white">
                    {{ store.strategyAccuracy === null ? '—' : `%${store.strategyAccuracy}` }}
                  </span>
                  <span class="text-[10px] uppercase tracking-wider text-white/50">
                    {{ t('stats.strategyAccuracy') }}
                  </span>
                </div>
              </div>

              <!-- Grade, Decisions & Streak -->
              <div class="flex-1 w-full space-y-3">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <h3 class="text-sm font-semibold text-white">{{ t('stats.strategyTitle') }}</h3>
                    <p class="text-xs text-white/55">{{ t('stats.strategySubtitle') }}</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="text-[10px] uppercase tracking-wider text-white/50">
                      {{ t('stats.gradeLabel') }}
                    </span>
                    <span
                      class="flex h-8 w-8 items-center justify-center rounded-lg border text-sm font-bold"
                      :class="gradeBadgeClass"
                    >
                      {{ strategyGrade ?? '—' }}
                    </span>
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-2.5 text-xs">
                  <div class="rounded-lg bg-black/25 px-3 py-2">
                    <div class="text-[10px] text-white/45">{{ t('stats.optimalMoves') }}</div>
                    <div class="tabular-nums text-sm font-bold text-white">
                      {{ store.stats.strategy.correct }} / {{ store.stats.strategy.decisions }}
                    </div>
                  </div>
                  <div class="rounded-lg bg-black/25 px-3 py-2">
                    <div class="text-[10px] text-white/45">{{ t('stats.bestStreak') }}</div>
                    <div class="tabular-nums text-sm font-bold text-[#f0d28c]">
                      {{ store.stats.strategy.bestStreak }}
                    </div>
                  </div>
                </div>

                <p v-if="strategyGrade === null" class="text-[11px] text-white/45">
                  {{ t('stats.gradeNeedDecisions') }}
                </p>
              </div>
            </div>
          </div>

          <!-- Horizontal Mistake Bars by Category -->
          <div class="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-white/65">
              {{ t('stats.mistakesByCategory') }}
            </h3>
            <div class="space-y-2.5">
              <div v-for="cat in mistakeCategories" :key="cat.key" class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="text-white/80">{{ cat.label }}</span>
                  <span
                    class="tabular-nums font-semibold"
                    :class="cat.count > 0 ? 'text-amber-200' : 'text-white/45'"
                  >
                    {{ cat.count }}
                  </span>
                </div>
                <div class="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    class="h-full rounded-full transition-all duration-300"
                    :class="cat.count > 0 ? 'bg-amber-400/85' : 'bg-white/10'"
                    :style="{ width: `${cat.pct}%` }"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Focus Coaching Tip -->
          <div
            v-if="weakestCategory"
            class="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100"
          >
            <div class="font-semibold text-amber-200 mb-0.5">
              {{ t('stats.focusTipTitle', { category: weakestCategoryLabel }) }}
            </div>
            <p class="text-white/80 leading-relaxed">{{ t(`stats.focusTip.${weakestCategory}`) }}</p>
          </div>
          <div
            v-else-if="store.stats.strategy.decisions > 0"
            class="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100"
          >
            ✓ {{ t('stats.perfectPlayNote') }}
          </div>
        </div>

        <!-- TAB 3: ROUND HISTORY -->
        <div v-else class="space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <button
                v-for="f in historyFilters"
                :key="f.id"
                :id="`stats-filter-${f.id}`"
                type="button"
                class="rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer"
                :class="
                  historyFilter === f.id
                    ? 'border-[#d9b466]/60 bg-[#d9b466]/20 text-[#f7e7ba]'
                    : 'border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.08]'
                "
                @click="historyFilter = f.id"
              >
                {{ f.label }}
                <span class="ml-1 tabular-nums opacity-65">({{ f.count }})</span>
              </button>
            </div>
            <span class="text-[11px] text-white/40">{{ t('stats.historyLimitNote') }}</span>
          </div>

          <div
            v-if="store.stats.history.length === 0"
            class="rounded-xl border border-dashed border-white/10 py-8 text-center text-xs text-white/45"
          >
            {{ t('stats.noRounds') }}
          </div>

          <div
            v-else-if="filteredHistory.length === 0"
            class="rounded-xl border border-dashed border-white/10 py-8 text-center text-xs text-white/45"
          >
            {{ t('stats.noFilteredRounds') }}
          </div>

          <div v-else class="max-h-72 space-y-1.5 overflow-y-auto pr-1">
            <div
              v-for="item in filteredHistory"
              :key="item.id"
              class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs"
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

                <span
                  v-if="getLoungeChipMeta(item.loungeId)"
                  class="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/30 px-2 py-0.5 text-[10px] text-white/75"
                >
                  <span
                    class="h-1.5 w-1.5 rounded-full"
                    :class="getLoungeChipMeta(item.loungeId)?.swatch"
                  />
                  {{ getLoungeChipMeta(item.loungeId)?.name }}
                </span>

                <span class="ml-0.5 text-white/45">
                  {{ t('stats.dealerTotal', { total: item.dealerTotal }) }}
                </span>
              </div>

              <div class="flex items-center gap-3 tabular-nums">
                <span class="text-white/50">{{ t('stats.betAmount', { amount: item.totalBet }) }}</span>
                <span
                  v-if="typeof item.bankrollAfter === 'number'"
                  class="hidden sm:inline text-[11px] text-white/45"
                >
                  {{ t('stats.bankrollAfterLabel', { amount: item.bankrollAfter.toLocaleString('en-US') }) }}
                </span>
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

        <!-- Footer with Safe 2-Click Reset -->
        <div class="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5">
          <button
            id="btn-reset-stats"
            type="button"
            class="rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer"
            :class="
              confirmingReset
                ? 'border-red-400 bg-red-600/35 text-white animate-pulse'
                : 'border-red-400/30 bg-red-500/10 text-red-300 hover:bg-red-500/20'
            "
            @click="handleResetClick"
          >
            {{ confirmingReset ? t('stats.resetConfirm') : t('stats.reset') }}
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
