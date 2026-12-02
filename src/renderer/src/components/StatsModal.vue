<script setup lang="ts">
import { useGameStore } from '@renderer/stores/gameStore'
import type { HandOutcome } from '@shared/types'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const store = useGameStore()

function formatSignedCurrency(val: number): string {
  if (val > 0) return `+$${val.toLocaleString('en-US')}`
  if (val < 0) return `-$${Math.abs(val).toLocaleString('en-US')}`
  return '$0'
}

function outcomeLabel(o: HandOutcome): string {
  switch (o) {
    case 'blackjack':
      return 'BJ'
    case 'win':
      return 'Kazanç'
    case 'push':
      return 'Berabere'
    case 'bust':
      return 'Bust'
    case 'lose':
      return 'Kayıp'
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
      <div class="modal-panel w-full max-w-xl rounded-2xl p-6 text-white">
        <div class="mb-5 flex items-center justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 class="font-casino text-xl font-bold text-[#f7f2e7]">İstatistikler</h2>
            <p class="text-xs text-white/55">Yerel olarak kaydedilen performans özeti</p>
          </div>
          <button
            id="btn-close-stats"
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/70 transition hover:bg-white/10 hover:text-white cursor-pointer"
            @click="emit('close')"
          >
            ✕
          </button>
        </div>

        <!-- Key Metrics -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div class="text-[11px] text-white/55">Kazanma Oranı</div>
            <div class="tabular-nums mt-1 text-xl font-bold text-[#f0d28c]">
              %{{ store.winRate }}
            </div>
          </div>

          <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div class="text-[11px] text-white/55">Net Kâr / Zarar</div>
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
            <div class="text-[11px] text-white/55">Blackjack</div>
            <div class="tabular-nums mt-1 text-xl font-bold text-white">
              {{ store.stats.blackjacks }}
            </div>
          </div>

          <div class="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div class="text-[11px] text-white/55">En İyi Seri</div>
            <div class="tabular-nums mt-1 text-xl font-bold text-white">
              {{ store.stats.bestStreak }}
            </div>
          </div>
        </div>

        <!-- Secondary counters -->
        <div
          class="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-4 py-2.5 text-xs text-white/75"
        >
          <span>Oynanan El: <strong class="tabular-nums text-white">{{ store.stats.handsPlayed }}</strong></span>
          <span>Kazanç: <strong class="tabular-nums text-emerald-400">{{ store.stats.wins }}</strong></span>
          <span>Berabere: <strong class="tabular-nums text-stone-200">{{ store.stats.pushes }}</strong></span>
          <span>Kayıp: <strong class="tabular-nums text-red-400">{{ store.stats.losses }}</strong></span>
          <span>
            En Büyük Kazanç:
            <strong class="tabular-nums text-[#f0d28c]">
              ${{ store.stats.biggestWin.toLocaleString('en-US') }}
            </strong>
          </span>
        </div>

        <!-- Recent History -->
        <div class="mb-5">
          <div class="mb-2 flex items-center justify-between">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-white/60">
              Son Turlar
            </h3>
            <span class="text-[11px] text-white/40">Son 30 tur saklanır</span>
          </div>

          <div
            v-if="store.stats.history.length === 0"
            class="rounded-xl border border-dashed border-white/10 py-6 text-center text-xs text-white/45"
          >
            Henüz tamamlanmış bir tur yok.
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
                <span class="ml-1 text-white/45">Krupiye: {{ item.dealerTotal }}</span>
              </div>

              <div class="flex items-center gap-3 tabular-nums">
                <span class="text-white/50">Bahis ${{ item.totalBet }}</span>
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
            İstatistikleri Sıfırla
          </button>

          <button
            type="button"
            class="rounded-lg bg-white/10 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 cursor-pointer"
            @click="emit('close')"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
