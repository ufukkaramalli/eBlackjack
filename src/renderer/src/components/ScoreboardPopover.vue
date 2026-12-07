<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@renderer/composables/useI18n'
import { useMultiplayerStore } from '@renderer/stores/multiplayerStore'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const mp = useMultiplayerStore()
const { t } = useI18n()

const sortedEntries = computed(() =>
  [...(mp.snapshot?.scoreboard ?? [])].sort((a, b) => b.netProfit - a.netProfit)
)

function formatNetProfit(net: number): string {
  if (net > 0) return `+$${net.toLocaleString('en-US')}`
  if (net < 0) return `-$${Math.abs(net).toLocaleString('en-US')}`
  return '$0'
}
</script>

<template>
  <Transition name="fade">
    <div
      v-if="open"
      id="mp-scoreboard-popover"
      role="dialog"
      :aria-label="t('mp.scoreboardTitle')"
      class="modal-panel absolute right-0 top-11 z-40 w-[340px] sm:w-[400px] overflow-hidden rounded-2xl p-3.5 text-white shadow-2xl"
    >
      <div class="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
        <h3 class="text-xs font-bold uppercase tracking-wider text-[#f0d28c]">
          {{ t('mp.scoreboardTitle') }}
        </h3>
        <button
          id="btn-close-scoreboard"
          type="button"
          class="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 text-xs text-white/65 transition hover:bg-white/10 hover:text-white cursor-pointer"
          :aria-label="t('settings.close')"
          @click="emit('close')"
        >
          ✕
        </button>
      </div>

      <table class="w-full text-left text-xs">
        <thead>
          <tr class="border-b border-white/10 text-[10px] uppercase tracking-wider text-white/45">
            <th class="py-1.5 pr-2 font-semibold">#</th>
            <th class="py-1.5 pr-2 font-semibold">{{ t('mp.playerCol') }}</th>
            <th class="py-1.5 px-2 text-right font-semibold">{{ t('mp.bankrollCol') }}</th>
            <th class="py-1.5 px-2 text-right font-semibold">{{ t('mp.rebuysCol') }}</th>
            <th class="py-1.5 pl-2 text-right font-semibold">{{ t('mp.netProfitCol') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-white/6">
          <tr
            v-for="(entry, index) in sortedEntries"
            :key="entry.seatId"
            :class="[
              entry.seatId === mp.localSeatId ? 'bg-[#d9b466]/10' : '',
              !entry.connected ? 'opacity-65' : ''
            ]"
          >
            <td class="tabular-nums py-2 pr-2 font-semibold text-white/55">
              {{ index + 1 }}
            </td>
            <td class="py-2 pr-2 max-w-[130px]">
              <div class="flex items-center gap-1 min-w-0">
                <span
                  class="truncate font-semibold"
                  :class="entry.seatId === mp.localSeatId ? 'text-[#f4da9c]' : 'text-white'"
                >
                  {{ entry.nickname }}
                </span>
                <span
                  v-if="entry.seatId === mp.snapshot?.hostSeatId"
                  class="shrink-0 text-[10px] text-[#f0d28c]"
                  :title="t('mp.hostCrown')"
                >
                  ★
                </span>
                <span
                  v-if="!entry.connected"
                  class="shrink-0 rounded bg-red-900/70 px-1 py-0.5 text-[9px] text-red-200"
                >
                  {{ t('mp.disconnectedTag') }}
                </span>
              </div>
            </td>
            <td class="tabular-nums py-2 px-2 text-right font-medium text-white/85">
              ${{ entry.bankroll.toLocaleString('en-US') }}
            </td>
            <td class="tabular-nums py-2 px-2 text-right text-white/65">
              {{ entry.rebuys }}
            </td>
            <td
              class="tabular-nums py-2 pl-2 text-right font-bold"
              :class="
                entry.netProfit > 0
                  ? 'text-emerald-300'
                  : entry.netProfit < 0
                    ? 'text-red-300'
                    : 'text-white/60'
              "
            >
              {{ formatNetProfit(entry.netProfit) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </Transition>
</template>
