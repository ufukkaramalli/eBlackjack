<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { getSideBetOutcomeKey } from '@shared/engine/sideBets'
import { useGameStore } from '@renderer/stores/gameStore'
import { useMultiplayerStore } from '@renderer/stores/multiplayerStore'
import { useI18n } from '@renderer/composables/useI18n'
import TopBar from '@renderer/components/TopBar.vue'
import HandArea from '@renderer/components/HandArea.vue'
import ChipTray from '@renderer/components/ChipTray.vue'
import ActionBar from '@renderer/components/ActionBar.vue'
import DealerShoe from '@renderer/components/DealerShoe.vue'
import ChipStack from '@renderer/components/ChipStack.vue'
import CoachHud from '@renderer/components/CoachHud.vue'
import StatsModal from '@renderer/components/StatsModal.vue'
import SettingsModal from '@renderer/components/SettingsModal.vue'
import LoungeLobby from '@renderer/components/LoungeLobby.vue'
import MultiplayerTable from '@renderer/components/MultiplayerTable.vue'
import AiSeatCard from '@renderer/components/AiSeatCard.vue'
import logoMark from '@renderer/assets/logo-mark.png'

const store = useGameStore()
const mpStore = useMultiplayerStore()
const { t } = useI18n()

const statsOpen = ref(false)
const settingsOpen = ref(false)

const isSplitMode = computed(() => store.round.playerHands.length > 1)
const showChipTray = computed(
  () => store.round.phase === 'betting' || store.round.phase === 'round-over'
)

const isHotStreak = computed(() => store.stats.currentStreak >= 3)

const ppSettlement = computed(() =>
  store.round.sideBetResults.find((r) => r.type === 'perfectPairs') ?? null
)
const t21Settlement = computed(() =>
  store.round.sideBetResults.find((r) => r.type === 'twentyOnePlusThree') ?? null
)

const unlockToastText = computed(() => {
  if (!store.unlockNotice) return ''
  if (store.unlockNotice.kind === 'lounge') {
    return t('lounge.unlockedToast', {
      name: t(`lounge.${store.unlockNotice.id}.name` as Parameters<typeof t>[0])
    })
  }
  return t('badge.unlockedToast', {
    name: t(`badge.${store.unlockNotice.id}.title` as Parameters<typeof t>[0])
  })
})

const ruleInscription = computed(() =>
  t('table.rulesLine', {
    dealerRule: store.settings.dealerHitsSoft17
      ? t('table.dealerHitsSoft17')
      : t('table.dealerStands17')
  }).toUpperCase()
)

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName?.toUpperCase()
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable)
}

function isTextInputFocused(e: KeyboardEvent): boolean {
  return (
    isEditableTarget(e.target) ||
    isEditableTarget(document.activeElement) ||
    document.activeElement?.id === 'input-mp-chat'
  )
}

function handleKeyDown(e: KeyboardEvent): void {
  if (e.metaKey || e.ctrlKey || e.altKey) return

  if (e.key === 'Escape') {
    statsOpen.value = false
    settingsOpen.value = false
    return
  }

  if (isTextInputFocused(e)) return

  const key = e.key.toLowerCase()

  if (mpStore.inRoom) {
    if (statsOpen.value || settingsOpen.value || mpStore.reconnecting) return

    if (
      (key === ' ' || key === 'enter') &&
      (document.activeElement?.tagName ?? '').toUpperCase() !== 'BUTTON'
    ) {
      if (mpStore.canRebuy) {
        e.preventDefault()
        mpStore.rebuy()
      } else if (
        (mpStore.snapshot?.phase === 'betting' || mpStore.snapshot?.phase === 'round-over') &&
        (mpStore.localSeat?.ready || mpStore.canDeal)
      ) {
        e.preventDefault()
        mpStore.toggleReady()
      }
      return
    }

    if (mpStore.canAct) {
      if (key === 'h' && mpStore.allowHit) mpStore.hit()
      else if (key === 's' && mpStore.allowStand) mpStore.stand()
      else if (key === 'd' && mpStore.allowDouble) mpStore.doubleDown()
      else if (key === 'p' && mpStore.allowSplit) mpStore.split()
    }
    return
  }

  if (store.currentView !== 'table' || statsOpen.value || settingsOpen.value) return

  if ((key === ' ' || key === 'enter') && showChipTray.value && store.canDeal) {
    e.preventDefault()
    void store.deal()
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
  store.cleanupUpdateListener()
})
</script>

<template>
  <div
    class="casino-table-bg flex h-full w-full flex-col overflow-hidden"
    :class="{ 'table-hot-streak': !mpStore.inRoom && isHotStreak }"
  >
    <!-- Top Header Rail (Solo Table View Only) -->
    <TopBar
      v-if="!mpStore.inRoom && store.currentView === 'table'"
      class="shrink-0"
    />

    <!-- Non-intrusive Update Banner -->
    <Transition name="fade">
      <div
        v-if="store.showUpdateBanner"
        id="update-available-banner"
        role="status"
        class="relative z-20 flex shrink-0 items-center justify-center gap-3 border-b border-slate-300/20 bg-[#0b0e12]/90 px-4 py-1.5 text-xs text-slate-200 backdrop-blur-md"
      >
        <span
          class="inline-block h-1.5 w-1.5 rounded-full"
          :class="store.hasUpdateDownloadError ? 'bg-amber-400' : 'bg-emerald-400'"
        />

        <!-- Downloading -->
        <template v-if="store.isUpdateDownloading">
          <span class="tabular-nums">
            {{
              t('update.downloading', {
                version: store.updateState?.latestVersion ?? '',
                progress: store.updateState?.downloadPercent ?? 0
              })
            }}
          </span>
          <div
            class="h-1.5 w-24 overflow-hidden rounded-full bg-white/15 sm:w-32"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-valuenow="store.updateState?.downloadPercent ?? 0"
          >
            <div
              class="h-full rounded-full bg-emerald-400 transition-all duration-200"
              :style="{ width: `${store.updateState?.downloadPercent ?? 0}%` }"
            />
          </div>
        </template>

        <!-- Downloaded / Ready to install -->
        <template v-else-if="store.isUpdateDownloaded">
          <span>
            {{ t('update.ready', { version: store.updateState?.latestVersion ?? '' }) }}
          </span>
          <button
            id="btn-install-update"
            type="button"
            class="rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-100 transition hover:bg-emerald-500/30 cursor-pointer"
            @click="store.installUpdateNow()"
          >
            {{ t('settings.installUpdate') }}
          </button>
          <button
            id="btn-dismiss-update"
            type="button"
            class="ml-1 flex h-5 w-5 items-center justify-center rounded text-white/55 transition hover:bg-white/10 hover:text-white cursor-pointer"
            :title="t('settings.close')"
            :aria-label="t('update.dismissAria')"
            @click="store.dismissUpdate()"
          >
            ✕
          </button>
        </template>

        <!-- Download error -->
        <template v-else-if="store.hasUpdateDownloadError">
          <span>{{ t('update.downloadFailed') }}</span>
          <button
            id="btn-retry-update"
            type="button"
            class="rounded-md border border-slate-200/35 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white transition hover:border-slate-200/60 hover:bg-white/20 cursor-pointer"
            @click="store.startUpdateDownload()"
          >
            {{ t('update.retry') }}
          </button>
          <button
            id="btn-fallback-download"
            type="button"
            class="rounded-md border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-white/80 transition hover:bg-white/15 hover:text-white cursor-pointer"
            @click="store.openUpdateDownload()"
          >
            {{ t('update.downloadInBrowser') }}
          </button>
          <button
            id="btn-dismiss-update"
            type="button"
            class="ml-1 flex h-5 w-5 items-center justify-center rounded text-white/55 transition hover:bg-white/10 hover:text-white cursor-pointer"
            :title="t('settings.close')"
            :aria-label="t('update.dismissAria')"
            @click="store.dismissUpdate()"
          >
            ✕
          </button>
        </template>

        <!-- Update available (auto or manual fallback) -->
        <template v-else-if="store.hasAvailableUpdate">
          <span>
            {{ t('update.available', { version: store.updateState?.latestVersion ?? '' }) }}
            <span v-if="store.appVersion" class="ml-1 text-white/50">
              {{ t('update.currentVersion', { version: store.appVersion }) }}
            </span>
          </span>
          <button
            v-if="store.canAutoUpdate"
            id="btn-download-update"
            type="button"
            class="rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-100 transition hover:bg-emerald-500/30 cursor-pointer"
            @click="store.startUpdateDownload()"
          >
            {{ t('update.updateNow') }}
          </button>
          <button
            v-else
            id="btn-download-update"
            type="button"
            class="rounded-md border border-slate-200/35 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white transition hover:border-slate-200/60 hover:bg-white/20 cursor-pointer"
            @click="store.openUpdateDownload()"
          >
            {{ t('settings.downloadUpdate') }}
          </button>
          <button
            id="btn-dismiss-update"
            type="button"
            class="ml-1 flex h-5 w-5 items-center justify-center rounded text-white/55 transition hover:bg-white/10 hover:text-white cursor-pointer"
            :title="t('settings.close')"
            :aria-label="t('update.dismissAria')"
            @click="store.dismissUpdate()"
          >
            ✕
          </button>
        </template>
      </div>
    </Transition>

    <!-- Shuffle toast -->
    <Transition name="fade">
      <div
        v-if="!mpStore.inRoom && store.shuffleNotice"
        class="pointer-events-none fixed top-16 left-1/2 z-40 -translate-x-1/2 rounded-full border border-[#d9b466]/50 bg-black/75 px-4 py-1.5 text-xs font-medium text-[#f0d28c] shadow-xl backdrop-blur"
      >
        {{ t('table.reshuffledNotice', { count: store.settings.deckCount }) }}
      </div>
    </Transition>

    <!-- Multiplayer Room / Entry Lounge Lobby / Solo Main Table Cross-Fade -->
    <Transition name="view-fade" mode="out-in">
      <MultiplayerTable
        v-if="mpStore.inRoom"
        key="multiplayer"
      />

      <LoungeLobby
        v-else-if="store.currentView === 'lobby'"
        key="lobby"
        @open-stats="statsOpen = true"
        @open-settings="settingsOpen = true"
      />

      <div v-else key="table" class="flex flex-1 min-h-0 flex-col">
        <!-- Main Felt Arena -->
        <main class="relative z-10 flex flex-1 min-h-0 flex-col items-center justify-between px-4 py-3 sm:py-5">
      <!-- Subtle urban chrome center-table logo watermark -->
      <img
        :src="logoMark"
        alt=""
        aria-hidden="true"
        draggable="false"
        class="pointer-events-none absolute top-[47%] left-1/2 -translate-x-1/2 -translate-y-1/2 h-[250px] w-[250px] sm:h-[300px] sm:w-[300px] select-none object-contain opacity-[0.075] mix-blend-screen"
      />

      <!-- Authentic curved gold felt arc decoration -->
      <svg
        class="pointer-events-none absolute inset-x-0 top-[36%] -translate-y-1/2 mx-auto w-full max-w-4xl opacity-45"
        viewBox="0 0 900 150"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <path id="felt-arc-path" d="M 70 36 Q 450 124 830 36" />
        </defs>
        <path
          d="M 48 22 Q 450 118 852 22"
          stroke="var(--gold)"
          stroke-opacity="0.28"
          stroke-width="1.2"
        />
        <path
          d="M 82 48 Q 450 134 818 48"
          stroke="var(--gold)"
          stroke-opacity="0.18"
          stroke-width="1"
        />
        <text
          fill="var(--gold)"
          fill-opacity="0.82"
          font-size="11.5"
          font-family="Georgia, serif"
          letter-spacing="4.2"
        >
          <textPath href="#felt-arc-path" startOffset="50%" text-anchor="middle">
            {{ ruleInscription }}
          </textPath>
        </text>
      </svg>

      <!-- Visual Dealer Shoe in upper-right corner -->
      <DealerShoe
        class="absolute top-4 right-5 z-10"
        :remaining="store.round.shoe.length"
        :total="store.round.shoeSize"
        :shuffling="store.shuffleNotice"
      />

      <!-- Non-intrusive Coach & Hi-Lo HUD in upper-left corner -->
      <CoachHud />

      <!-- Dealer Zone -->
      <section class="relative z-10 flex w-full justify-center">
        <HandArea
          :label="t('table.dealer')"
          :cards="store.round.dealerCards"
          :is-dealer="true"
          :compact="false"
        />
      </section>

      <!-- Center Status Banner & Insurance / Hot Streak -->
      <section class="relative z-10 mt-6 flex flex-col items-center gap-2 text-center">
        <div class="flex items-center gap-2">
          <div
            id="table-status-message"
            class="rounded-full border border-[#d9b466]/20 bg-black/40 px-4 py-1 text-xs sm:text-sm font-medium text-[#f7f2e7] shadow-md backdrop-blur-sm"
          >
            {{ store.tableStatusMessage }}
          </div>

          <span
            v-if="isHotStreak"
            id="hot-streak-pill"
            class="rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-200 shadow-md"
          >
            🔥 {{ t('table.hotStreak', { streak: store.stats.currentStreak }) }}
          </span>
        </div>

        <Transition name="fade">
          <div
            v-if="store.round.insuranceBet > 0"
            class="flex items-center gap-2 rounded-full border border-[#d9b466]/35 bg-black/35 px-3 py-1"
          >
            <ChipStack
              :amount="store.round.insuranceBet"
              variant="insurance"
              size="sm"
              :show-label="false"
            />
            <span class="text-xs text-[#f0d28c]">
              {{ t('table.insuranceChipLabel', { amount: store.round.insuranceBet.toLocaleString('en-US') }) }}
              <span v-if="store.round.insuranceOutcome === 'won'" class="ml-1 text-emerald-300 font-semibold">
                {{ t('table.insuranceWonBadge') }}
              </span>
              <span v-else-if="store.round.insuranceOutcome === 'lost'" class="ml-1 text-red-300">
                {{ t('table.insuranceLostBadge') }}
              </span>
            </span>
          </div>
        </Transition>
      </section>

      <!-- Player Zone with Flanking Side Bet Spots -->
      <section class="relative z-10 flex w-full flex-wrap items-end justify-center gap-4 sm:gap-8">
        <!-- Left Side Bet: Perfect Pairs -->
        <div
          v-if="!isSplitMode"
          class="hidden sm:flex flex-col items-center gap-1.5 self-end pb-4"
        >
          <div class="relative flex flex-col items-center">
            <button
              id="btn-sidebet-pp"
              type="button"
              :disabled="!showChipTray || store.isDealerAnimating"
              class="flex h-16 w-16 flex-col items-center justify-center rounded-full border transition cursor-pointer disabled:cursor-default"
              :class="
                ppSettlement?.won
                  ? 'border-emerald-300 bg-emerald-500/20 text-emerald-100 shadow-[0_0_20px_rgba(52,211,153,0.45)]'
                  : store.round.stagedSideBets.perfectPairs > 0
                    ? 'border-[#d9b466] bg-[#d9b466]/15 text-[#f7e7ba]'
                    : 'border-dashed border-[#d9b466]/40 bg-black/20 text-[#d9b466]/80 hover:border-[#d9b466]/80 hover:bg-black/35'
              "
              @click="showChipTray && store.addSideBet('perfectPairs')"
              @contextmenu.prevent="showChipTray && store.clearSideBet('perfectPairs')"
            >
              <span class="text-[9px] font-bold uppercase tracking-wider leading-tight">PP</span>
              <span
                v-if="showChipTray ? store.round.stagedSideBets.perfectPairs > 0 : (ppSettlement?.bet ?? 0) > 0"
                class="tabular-nums text-xs font-bold text-[#f7e7ba]"
              >
                ${{ showChipTray ? store.round.stagedSideBets.perfectPairs : ppSettlement?.bet }}
              </span>
              <span v-else class="text-[9px] text-white/50">25:1</span>
            </button>

            <button
              v-if="showChipTray && store.round.stagedSideBets.perfectPairs > 0"
              type="button"
              class="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-white/25 bg-black/80 text-[10px] text-white/80 hover:bg-red-600 hover:text-white cursor-pointer"
              :aria-label="t('sidebet.clearAria')"
              @click.stop="store.clearSideBet('perfectPairs')"
            >
              ✕
            </button>
          </div>
          <span class="text-[10px] font-medium text-white/60">{{ t('sidebet.perfectPairs') }}</span>
          <span
            v-if="ppSettlement?.won"
            class="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-200"
          >
            {{ t(getSideBetOutcomeKey(ppSettlement.kind)) }} +${{ ppSettlement.payout - ppSettlement.bet }}
          </span>
        </div>

        <template v-if="store.round.playerHands.length > 0">
          <HandArea
            v-for="(hand, idx) in store.round.playerHands"
            :key="hand.id"
            :label="isSplitMode ? t('table.handNumber', { index: idx + 1 }) : t('table.player')"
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
          :label="t('table.player')"
          :cards="[]"
          :bet="store.round.stagedBet"
        />

        <!-- Right Side Bet: 21+3 -->
        <div
          v-if="!isSplitMode"
          class="hidden sm:flex flex-col items-center gap-1.5 self-end pb-4"
        >
          <div class="relative flex flex-col items-center">
            <button
              id="btn-sidebet-213"
              type="button"
              :disabled="!showChipTray || store.isDealerAnimating"
              class="flex h-16 w-16 flex-col items-center justify-center rounded-full border transition cursor-pointer disabled:cursor-default"
              :class="
                t21Settlement?.won
                  ? 'border-emerald-300 bg-emerald-500/20 text-emerald-100 shadow-[0_0_20px_rgba(52,211,153,0.45)]'
                  : store.round.stagedSideBets.twentyOnePlusThree > 0
                    ? 'border-[#d9b466] bg-[#d9b466]/15 text-[#f7e7ba]'
                    : 'border-dashed border-[#d9b466]/40 bg-black/20 text-[#d9b466]/80 hover:border-[#d9b466]/80 hover:bg-black/35'
              "
              @click="showChipTray && store.addSideBet('twentyOnePlusThree')"
              @contextmenu.prevent="showChipTray && store.clearSideBet('twentyOnePlusThree')"
            >
              <span class="text-[9px] font-bold uppercase tracking-wider leading-tight">21+3</span>
              <span
                v-if="showChipTray ? store.round.stagedSideBets.twentyOnePlusThree > 0 : (t21Settlement?.bet ?? 0) > 0"
                class="tabular-nums text-xs font-bold text-[#f7e7ba]"
              >
                ${{ showChipTray ? store.round.stagedSideBets.twentyOnePlusThree : t21Settlement?.bet }}
              </span>
              <span v-else class="text-[9px] text-white/50">100:1</span>
            </button>

            <button
              v-if="showChipTray && store.round.stagedSideBets.twentyOnePlusThree > 0"
              type="button"
              class="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-white/25 bg-black/80 text-[10px] text-white/80 hover:bg-red-600 hover:text-white cursor-pointer"
              :aria-label="t('sidebet.clearAria')"
              @click.stop="store.clearSideBet('twentyOnePlusThree')"
            >
              ✕
            </button>
          </div>
          <span class="text-[10px] font-medium text-white/60">{{ t('sidebet.twentyOnePlusThree') }}</span>
          <span
            v-if="t21Settlement?.won"
            class="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-200"
          >
            {{ t(getSideBetOutcomeKey(t21Settlement.kind)) }} +${{ t21Settlement.payout - t21Settlement.bet }}
          </span>
        </div>
      </section>

      <!-- AI Tablemate Seats flanking bottom corners on wide screens -->
      <template v-if="store.settings.aiTablematesEnabled && store.round.playerHands.length < 3">
        <AiSeatCard
          v-if="store.aiSeats[0]"
          :seat="store.aiSeats[0]"
          class="pointer-events-none absolute left-5 bottom-4 z-10 hidden lg:block"
        />
        <AiSeatCard
          v-if="store.aiSeats[1]"
          :seat="store.aiSeats[1]"
          class="pointer-events-none absolute right-5 bottom-4 z-10 hidden lg:block"
        />
      </template>

    </main>

      <!-- Fixed-Height Bottom Controls Rail (never shifts vertically between phases) -->
      <footer
        id="table-footer"
        class="table-panel relative z-20 flex h-[90px] shrink-0 items-center border-x-0 border-b-0 px-5"
      >
        <Transition name="rail-swap" mode="out-in">
          <ChipTray v-if="showChipTray" key="chips" />
          <ActionBar v-else key="actions" />
        </Transition>
      </footer>
      </div>
    </Transition>

    <!-- Lounge / Badge Unlock Toast -->
    <Transition name="fade">
      <div
        v-if="!mpStore.inRoom && store.unlockNotice"
        id="unlock-toast"
        role="status"
        class="pointer-events-auto fixed right-5 bottom-26 z-40 flex items-center gap-2.5 rounded-xl border border-[#d9b466]/60 bg-[#0d1015]/95 px-4 py-2.5 text-xs font-semibold text-[#f7e7ba] shadow-2xl backdrop-blur-md"
      >
        <span>★</span>
        <span>{{ unlockToastText }}</span>
        <button
          type="button"
          class="ml-1 text-white/50 hover:text-white cursor-pointer"
          @click="store.clearUnlockNotice()"
        >
          ✕
        </button>
      </div>
    </Transition>

    <!-- Modals -->
    <StatsModal :open="statsOpen" @close="statsOpen = false" />
    <SettingsModal :open="settingsOpen" @close="settingsOpen = false" />
  </div>
</template>
