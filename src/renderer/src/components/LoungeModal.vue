<script setup lang="ts">
import { ref } from 'vue'
import { BADGE_DEFINITIONS, getBadgeProgress } from '@shared/engine/challenges'
import {
  getLoungeUnlockProgress,
  LOUNGE_ORDER,
  LOUNGES
} from '@shared/engine/lounges'
import type { LoungeId, TableTheme } from '@shared/types'
import { useGameStore } from '@renderer/stores/gameStore'
import { useI18n } from '@renderer/composables/useI18n'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const store = useGameStore()
const { t } = useI18n()

const activeTab = ref<'lounges' | 'badges'>('lounges')

const THEME_SWATCH: Record<TableTheme, string> = {
  emerald: 'bg-[#165239]',
  midnight: 'bg-[#17314a]',
  burgundy: 'bg-[#5d1924]',
  obsidian: 'bg-[#161a20]'
}

function chooseLounge(id: LoungeId): void {
  if (!store.unlockedLounges.includes(id)) return
  store.selectLounge(id)
  emit('close')
}
</script>

<template>
  <Transition name="fade">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      @click.self="emit('close')"
    >
      <div class="modal-panel max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 text-white">
        <div class="mb-4 flex items-center justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 class="font-casino text-xl font-bold text-[#f7f2e7]">{{ t('lounge.modalTitle') }}</h2>
            <p class="text-xs text-white/55">{{ t('lounge.modalSubtitle') }}</p>
          </div>
          <button
            id="btn-close-lounges"
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/70 transition hover:bg-white/10 hover:text-white cursor-pointer"
            :aria-label="t('stats.close')"
            @click="emit('close')"
          >
            ✕
          </button>
        </div>

        <!-- Tabs -->
        <div class="mb-4 flex items-center gap-2">
          <button
            id="tab-lounges"
            type="button"
            class="rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer"
            :class="
              activeTab === 'lounges'
                ? 'border-[#d9b466] bg-[#d9b466]/18 text-[#f7e7ba]'
                : 'border-white/10 bg-white/[0.03] text-white/65 hover:bg-white/[0.08]'
            "
            @click="activeTab = 'lounges'"
          >
            {{ t('lounge.tabLounges') }} ({{ store.unlockedLounges.length }}/{{ LOUNGE_ORDER.length }})
          </button>

          <button
            id="tab-badges"
            type="button"
            class="rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer"
            :class="
              activeTab === 'badges'
                ? 'border-[#d9b466] bg-[#d9b466]/18 text-[#f7e7ba]'
                : 'border-white/10 bg-white/[0.03] text-white/65 hover:bg-white/[0.08]'
            "
            @click="activeTab = 'badges'"
          >
            {{ t('lounge.tabBadges') }} ({{ store.stats.unlockedBadges.length }}/{{ BADGE_DEFINITIONS.length }})
          </button>
        </div>

        <!-- Lounges List -->
        <div v-if="activeTab === 'lounges'" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            v-for="id in LOUNGE_ORDER"
            :key="id"
            class="flex flex-col justify-between rounded-xl border p-4 transition"
            :class="
              store.settings.loungeId === id
                ? 'border-[#d9b466] bg-[#d9b466]/12 shadow-[0_0_20px_rgba(217,180,102,0.16)]'
                : store.unlockedLounges.includes(id)
                  ? 'border-white/12 bg-white/[0.03] hover:border-white/25'
                  : 'border-white/[0.07] bg-black/25 opacity-75'
            "
          >
            <div>
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2.5">
                  <span
                    class="h-4 w-4 rounded-full border border-white/35 shrink-0"
                    :class="THEME_SWATCH[LOUNGES[id].recommendedTheme]"
                  />
                  <h3 class="text-sm font-bold text-[#f7f2e7]">{{ t(LOUNGES[id].nameKey) }}</h3>
                </div>

                <span
                  v-if="store.settings.loungeId === id"
                  class="rounded-full bg-[#d9b466] px-2 py-0.5 text-[10px] font-bold text-[#171207]"
                >
                  {{ t('lounge.activeBadge') }}
                </span>
                <span
                  v-else-if="!store.unlockedLounges.includes(id)"
                  class="rounded-full border border-white/15 bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold text-white/60"
                >
                  {{ t('lounge.lockedBadge') }}
                </span>
              </div>

              <p class="mt-1.5 text-xs text-white/60">{{ t(LOUNGES[id].taglineKey) }}</p>

              <div class="mt-3 space-y-1 text-[11px] text-white/75 tabular-nums">
                <div>
                  {{
                    t('lounge.limitsLine', {
                      min: LOUNGES[id].minBet.toLocaleString('en-US'),
                      max: LOUNGES[id].maxBet.toLocaleString('en-US')
                    })
                  }}
                </div>
                <div class="text-white/55">
                  {{
                    t('lounge.sideBetLimit', {
                      max: LOUNGES[id].maxSideBet.toLocaleString('en-US')
                    })
                  }}
                  · {{ LOUNGES[id].defaultDeckCount }}D ·
                  {{ LOUNGES[id].defaultDealerHitsSoft17 ? 'H17' : 'S17' }}
                </div>
              </div>
            </div>

            <div class="mt-4 pt-3 border-t border-white/10">
              <template v-if="store.unlockedLounges.includes(id)">
                <button
                  :id="`btn-select-lounge-${id}`"
                  type="button"
                  :disabled="store.settings.loungeId === id || store.isDealerAnimating"
                  class="w-full rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer disabled:cursor-default"
                  :class="
                    store.settings.loungeId === id
                      ? 'bg-white/10 text-[#f0d28c]'
                      : 'bg-gradient-to-b from-[#e7c578] to-[#b88c38] text-[#1a1306] hover:brightness-110'
                  "
                  @click="chooseLounge(id)"
                >
                  {{
                    store.settings.loungeId === id
                      ? t('lounge.activeBadge')
                      : t('lounge.enterButton')
                  }}
                </button>
              </template>
              <template v-else>
                <div class="text-[11px] text-amber-200/80 mb-1.5">
                  {{
                    t('lounge.unlockCondition', {
                      bankroll: LOUNGES[id].unlockBankroll.toLocaleString('en-US'),
                      hands: LOUNGES[id].unlockHands
                    })
                  }}
                </div>
                <div class="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    class="h-full rounded-full bg-[#d9b466] transition-all duration-300"
                    :style="{
                      width: `${getLoungeUnlockProgress(id, store.round.bankroll, store.stats)}%`
                    }"
                  />
                </div>
              </template>
            </div>
          </div>
        </div>

        <!-- Badges Grid -->
        <div v-else class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div
            v-for="badge in BADGE_DEFINITIONS"
            :key="badge.id"
            class="flex items-start gap-3 rounded-xl border p-3.5 transition"
            :class="
              store.stats.unlockedBadges.includes(badge.id)
                ? 'border-[#d9b466]/55 bg-[#d9b466]/10'
                : 'border-white/10 bg-white/[0.025] opacity-70'
            "
          >
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-lg"
              :class="
                store.stats.unlockedBadges.includes(badge.id)
                  ? 'border-[#d9b466]/60 bg-[#d9b466]/20 text-[#f7e7ba]'
                  : 'border-white/10 bg-black/30 text-white/40'
              "
            >
              {{ badge.icon }}
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <h4 class="truncate text-xs font-bold text-white">{{ t(badge.titleKey) }}</h4>
                <span
                  v-if="store.stats.unlockedBadges.includes(badge.id)"
                  class="text-[11px] font-bold text-emerald-300"
                >
                  ✓
                </span>
              </div>
              <p class="mt-0.5 text-[11px] leading-snug text-white/60">{{ t(badge.descKey) }}</p>

              <div
                v-if="!store.stats.unlockedBadges.includes(badge.id)"
                class="mt-2 flex items-center gap-2"
              >
                <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    class="h-full rounded-full bg-[#d9b466]/80 transition-all duration-300"
                    :style="{
                      width: `${getBadgeProgress(badge, store.stats, store.round.bankroll).percent}%`
                    }"
                  />
                </div>
                <span class="tabular-nums text-[10px] text-white/50">
                  {{ getBadgeProgress(badge, store.stats, store.round.bankroll).current }}/{{
                    badge.target
                  }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>
