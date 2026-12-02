<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useGameStore } from '@renderer/stores/gameStore'
import TopBar from '@renderer/components/TopBar.vue'
import HandArea from '@renderer/components/HandArea.vue'
import ChipTray from '@renderer/components/ChipTray.vue'
import ActionBar from '@renderer/components/ActionBar.vue'
import StatsModal from '@renderer/components/StatsModal.vue'
import SettingsModal from '@renderer/components/SettingsModal.vue'

const store = useGameStore()

const statsOpen = ref(false)
const settingsOpen = ref(false)

const isSplitMode = computed(() => store.round.playerHands.length > 1)
const showChipTray = computed(
  () => store.round.phase === 'betting' || store.round.phase === 'round-over'
)

const ruleInscription = computed(() =>
  store.settings.dealerHitsSoft17
    ? 'BLACKJACK PAYS 3 TO 2 · DEALER HITS SOFT 17'
    : 'BLACKJACK PAYS 3 TO 2 · DEALER STANDS ON ALL 17s'
)

function handleKeyDown(e: KeyboardEvent): void {
  if (e.metaKey || e.ctrlKey || e.altKey) return

  if (e.key === 'Escape') {
    statsOpen.value = false
    settingsOpen.value = false
    return
  }

  if (statsOpen.value || settingsOpen.value) return

  const key = e.key.toLowerCase()

  if ((key === ' ' || key === 'enter') && showChipTray.value && store.canDeal) {
    e.preventDefault()
    store.deal()
    return
  }

  if (store.round.phase === 'player-turn') {
    if (key === 'h' && store.allowHit) store.hit()
    else if (key === 's' && store.allowStand) store.stand()
    else if (key === 'd' && store.allowDouble) store.doubleDown()
    else if (key === 'p' && store.allowSplit) store.split()
  }
}

onMounted(() => {
  void store.init()
  window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})
</script>

<template>
  <div class="casino-table-bg flex h-full w-full flex-col justify-between overflow-hidden">
    <!-- Top Header Rail -->
    <TopBar @open-stats="statsOpen = true" @open-settings="settingsOpen = true" />

    <!-- Shuffle toast -->
    <Transition name="fade">
      <div
        v-if="store.shuffleNotice"
        class="pointer-events-none fixed top-16 left-1/2 z-40 -translate-x-1/2 rounded-full border border-[#d9b466]/50 bg-black/75 px-4 py-1.5 text-xs font-medium text-[#f0d28c] shadow-xl backdrop-blur"
      >
        Deste yeniden karıştırıldı ({{ store.settings.deckCount }} deste)
      </div>
    </Transition>

    <!-- Main Felt Arena -->
    <main class="relative z-10 flex flex-1 flex-col items-center justify-between px-4 py-4 sm:py-6">
      <!-- Dealer Zone -->
      <section class="flex w-full justify-center">
        <HandArea
          label="Krupiye"
          :cards="store.round.dealerCards"
          :is-dealer="true"
          :compact="false"
        />
      </section>

      <!-- Table Inscription & Status Banner -->
      <section class="my-1 flex flex-col items-center text-center">
        <div
          class="font-casino text-[11px] sm:text-xs uppercase tracking-[0.26em] text-[#d9b466]/45"
        >
          {{ ruleInscription }}
        </div>

        <div
          id="table-status-message"
          class="mt-2 rounded-full border border-white/10 bg-black/30 px-4 py-1 text-xs sm:text-sm font-medium text-[#f7f2e7] backdrop-blur-sm"
        >
          {{ store.round.message }}
        </div>

        <div
          v-if="store.round.insuranceBet > 0"
          class="mt-1.5 text-[11px] text-[#f0d28c]/85"
        >
          Sigorta: ${{ store.round.insuranceBet.toLocaleString('en-US') }}
          <span v-if="store.round.insuranceOutcome === 'won'" class="text-emerald-300 font-semibold">
            (Kazandı · 2:1)
          </span>
          <span v-else-if="store.round.insuranceOutcome === 'lost'" class="text-red-300">
            (Kaybedildi)
          </span>
        </div>
      </section>

      <!-- Player Zone -->
      <section class="flex w-full flex-wrap items-end justify-center gap-3 sm:gap-6">
        <template v-if="store.round.playerHands.length > 0">
          <HandArea
            v-for="(hand, idx) in store.round.playerHands"
            :key="hand.id"
            :label="isSplitMode ? `El ${idx + 1}` : 'Oyuncu'"
            :cards="hand.cards"
            :bet="hand.bet"
            :is-split="hand.isSplit"
            :is-doubled="hand.isDoubled"
            :is-active="store.round.phase === 'player-turn' && store.round.activeHandIndex === idx"
            :outcome="hand.outcome"
            :payout="hand.payout"
            :compact="isSplitMode"
            :show-dual-soft="store.round.phase === 'player-turn' && !hand.isStood"
          />
        </template>

        <HandArea
          v-else
          label="Oyuncu"
          :cards="[]"
          :bet="store.round.stagedBet"
        />
      </section>
    </main>

    <!-- Bottom Controls Rail -->
    <footer
      class="table-panel relative z-20 border-x-0 border-b-0 px-5 py-3.5 sm:py-4"
    >
      <ChipTray v-if="showChipTray" />
      <ActionBar v-else />
    </footer>

    <!-- Modals -->
    <StatsModal :open="statsOpen" @close="statsOpen = false" />
    <SettingsModal :open="settingsOpen" @close="settingsOpen = false" />
  </div>
</template>
