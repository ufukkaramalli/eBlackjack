<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { formatChipLabel } from '@shared/engine/chips'
import { getSideBetOutcomeKey } from '@shared/engine/sideBets'
import type { PublicCard } from '@shared/multiplayer/protocol'
import type { Card } from '@shared/types'
import { useI18n } from '@renderer/composables/useI18n'
import { useGameStore } from '@renderer/stores/gameStore'
import { useMultiplayerStore } from '@renderer/stores/multiplayerStore'
import logoMark from '@renderer/assets/logo-mark.png'
import AiSeatCard from './AiSeatCard.vue'
import CasinoChip from './CasinoChip.vue'
import ChipStack from './ChipStack.vue'
import DealerShoe from './DealerShoe.vue'
import EmoteBar, { EMOTE_GLYPHS } from './EmoteBar.vue'
import FriendSeatCard from './FriendSeatCard.vue'
import HandArea from './HandArea.vue'
import RoomChatDrawer from './RoomChatDrawer.vue'
import ScoreboardPopover from './ScoreboardPopover.vue'

const mp = useMultiplayerStore()
const gameStore = useGameStore()
const { t } = useI18n()

const scoreboardOpen = ref(false)
const scoreboardContainerRef = ref<HTMLElement | null>(null)
const codeCopied = ref(false)
const shuffleToast = ref(false)

let copyTimer: ReturnType<typeof setTimeout> | null = null
let shuffleTimer: ReturnType<typeof setTimeout> | null = null

function toDisplayCards(cards: PublicCard[]): Card[] {
  return cards.map((c) => ({
    id: c.id,
    faceUp: c.faceUp,
    rank: c.rank ?? 'A',
    suit: c.suit ?? 'spades'
  }))
}

const roomCodeFormatted = computed(() =>
  mp.snapshot?.roomCode ? `E21-${mp.snapshot.roomCode}` : ''
)

const dealerDisplayCards = computed(() =>
  toDisplayCards(mp.snapshot?.dealerCards ?? [])
)

const isBetOrRoundOver = computed(
  () => mp.snapshot?.phase === 'betting' || mp.snapshot?.phase === 'round-over'
)

const isRoundOver = computed(() => mp.snapshot?.phase === 'round-over')

const isSplitMode = computed(() => (mp.localSeat?.hands.length ?? 0) > 1)

const localSideBetTotal = computed(() => {
  const sb = mp.localSeat?.stagedSideBets
  if (!sb) return 0
  return Math.max(0, sb.perfectPairs) + Math.max(0, sb.twentyOnePlusThree)
})

const availableLocalBalance = computed(() => {
  const seat = mp.localSeat
  if (!seat) return 0
  if (mp.snapshot?.phase === 'betting') {
    return Math.max(0, seat.bankroll - seat.stagedBet - localSideBetTotal.value)
  }
  return seat.bankroll
})

const displayBet = computed(() => {
  if (isRoundOver.value) {
    return (mp.localSeat?.hands ?? []).reduce((acc, h) => acc + h.bet, 0)
  }
  return mp.localSeat?.stagedBet ?? 0
})

const ppSettlement = computed(
  () => mp.localSeat?.sideBetResults.find((r) => r.type === 'perfectPairs') ?? null
)
const t21Settlement = computed(
  () => mp.localSeat?.sideBetResults.find((r) => r.type === 'twentyOnePlusThree') ?? null
)

const insuranceCost = computed(() => {
  const first = mp.localSeat?.hands[0]
  return first ? Math.floor(first.bet / 2) : 0
})

const localEmote = computed(() => {
  const id = mp.localSeat?.seatId
  return id ? mp.activeEmotesBySeat[id] ?? null : null
})

const activeTurnSeat = computed(() => {
  const activeId = mp.snapshot?.activeTurnSeatId
  if (!activeId) return null
  return mp.snapshot?.seats.find((s) => s.seatId === activeId) ?? null
})

const activeAiSeat = computed(() =>
  mp.snapshot?.aiSeats.find((ai) => ai.isActive) ?? null
)

const ruleInscription = computed(() =>
  t('table.rulesLine', {
    dealerRule: mp.activeLounge.defaultDealerHitsSoft17
      ? t('table.dealerHitsSoft17')
      : t('table.dealerStands17')
  }).toUpperCase()
)

const statusBannerText = computed(() => {
  if (mp.reconnecting) return t('mp.reconnecting')
  const phase = mp.snapshot?.phase
  if (!phase) return ''

  switch (phase) {
    case 'betting':
      return t('mp.waitingForBets')
    case 'dealing':
      return t('engine.dealing')
    case 'insurance':
      return t('action.insurancePrompt')
    case 'player-turns':
      if (mp.canAct) return t('mp.yourTurn')
      return activeTurnSeat.value ? activeTurnSeat.value.nickname : t('engine.dealing')
    case 'ai-turns':
      return activeAiSeat.value ? activeAiSeat.value.profile.name : t('action.dealerDrawing')
    case 'dealer-turn':
      return t('action.dealerDrawing')
    case 'round-over': {
      const hands = mp.localSeat?.hands ?? []
      if (hands.length === 1) {
        const outcome = hands[0].outcome
        if (outcome === 'blackjack') return t('hand.outcome.blackjack')
        if (outcome === 'win') return t('hand.outcome.win')
        if (outcome === 'push') return t('hand.outcome.push')
        if (outcome === 'bust') return t('hand.outcome.bust')
        if (outcome === 'lose') return t('hand.outcome.lose')
      }
      return t('engine.roundFinished')
    }
  }
})

const pingToneClass = computed(() => {
  if (mp.pingMs === null) return 'bg-slate-400'
  if (mp.pingMs < 100) return 'bg-emerald-400'
  if (mp.pingMs < 220) return 'bg-amber-400'
  return 'bg-red-400'
})

const canAddChip = (val: number): boolean => {
  if (!mp.canBet || !mp.localSeat) return false
  const maxAllowed = Math.min(
    Math.max(0, mp.localSeat.bankroll - localSideBetTotal.value),
    mp.activeLounge.maxBet
  )
  return mp.localSeat.stagedBet + val <= maxAllowed
}

const canClearBet = computed(() => {
  if (!mp.canBet || !mp.localSeat) return false
  return mp.localSeat.stagedBet > 0 || localSideBetTotal.value > 0
})

const canRebet = computed(() => {
  if (!mp.canBet || !mp.localSeat) return false
  return (
    mp.lastBetAmount > 0 &&
    mp.localSeat.stagedBet === 0 &&
    mp.localSeat.bankroll - localSideBetTotal.value > 0
  )
})

const canDoubleBet = computed(() => {
  if (!mp.canBet || !mp.localSeat) return false
  const base = mp.localSeat.stagedBet > 0 ? mp.localSeat.stagedBet : mp.lastBetAmount
  return base > 0 && mp.localSeat.bankroll - localSideBetTotal.value > 0
})

const canAllIn = computed(() => {
  if (!mp.canBet || !mp.localSeat) return false
  return mp.localSeat.bankroll - localSideBetTotal.value > 0
})

const isReadyToggleDisabled = computed(() => {
  if (!mp.inRoom || mp.reconnecting || !mp.snapshot || !mp.localSeat) return true
  if (mp.snapshot.phase === 'round-over') return false
  if (mp.snapshot.phase === 'betting') {
    return !mp.localSeat.ready && !mp.canDeal
  }
  return true
})

async function copyRoomCode(): Promise<void> {
  const text = roomCodeFormatted.value
  if (!text) return
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
    }
  } catch {
    // Ignore clipboard rejection in restricted contexts
  }
  codeCopied.value = true
  if (copyTimer) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => {
    codeCopied.value = false
    copyTimer = null
  }, 1800)
}

function syncTheme(): void {
  const targetTheme = mp.inRoom
    ? mp.activeLounge.recommendedTheme
    : gameStore.settings.theme
  document.documentElement.setAttribute('data-theme', targetTheme)
}

function toggleSound(): void {
  gameStore.updateSettings({ soundEnabled: !gameStore.settings.soundEnabled })
  syncTheme()
}

function handleDocumentClick(e: MouseEvent): void {
  if (!scoreboardOpen.value) return
  if (
    scoreboardContainerRef.value &&
    !scoreboardContainerRef.value.contains(e.target as Node)
  ) {
    scoreboardOpen.value = false
  }
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

function handleKeyDown(e: KeyboardEvent): void {
  if (e.metaKey || e.ctrlKey || e.altKey) return

  if (e.key === 'Escape') {
    scoreboardOpen.value = false
    if (mp.chatOpen) {
      mp.setChatOpen(false)
    }
    return
  }

  if (isEditableTarget(e.target) || isEditableTarget(document.activeElement)) return
  if (document.activeElement?.id === 'input-mp-chat') return
  if (!mp.inRoom || mp.reconnecting) return

  const key = e.key.toLowerCase()

  if ((key === ' ' || key === 'enter') && isBetOrRoundOver.value) {
    const activeEl = document.activeElement as HTMLElement | null
    if (activeEl?.tagName === 'BUTTON') return
    if (!isReadyToggleDisabled.value) {
      e.preventDefault()
      mp.toggleReady()
    }
    return
  }

  if (mp.canAct) {
    if (key === 'h' && mp.allowHit) mp.hit()
    else if (key === 's' && mp.allowStand) mp.stand()
    else if (key === 'd' && mp.allowDouble) mp.doubleDown()
    else if (key === 'p' && mp.allowSplit) mp.split()
  }
}

watch(
  () => [mp.inRoom, mp.activeLounge.recommendedTheme, gameStore.settings] as const,
  () => {
    syncTheme()
  },
  { immediate: true }
)

watch(
  () => mp.snapshot?.reshuffledThisRound,
  (reshuffled, prev) => {
    if (reshuffled && !prev) {
      shuffleToast.value = true
      if (shuffleTimer) clearTimeout(shuffleTimer)
      shuffleTimer = setTimeout(() => {
        shuffleToast.value = false
        shuffleTimer = null
      }, 2200)
    } else if (!reshuffled) {
      shuffleToast.value = false
    }
  }
)

onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
  window.addEventListener('keydown', handleKeyDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick)
  window.removeEventListener('keydown', handleKeyDown)
  if (copyTimer) clearTimeout(copyTimer)
  if (shuffleTimer) clearTimeout(shuffleTimer)
  document.documentElement.setAttribute('data-theme', gameStore.settings.theme)
})
</script>

<template>
  <div class="flex flex-1 min-h-0 flex-col">
    <!-- Multiplayer Top Header Chrome -->
    <header
      class="table-panel relative z-20 flex shrink-0 items-center justify-between gap-3 border-x-0 border-t-0 px-4 py-2.5 sm:px-5"
    >
      <!-- Left: Brand + Room Lounge Rules + Click-to-Copy Room Code + Leave Room -->
      <div class="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <div class="flex items-center gap-2 shrink-0">
          <div class="brand-chrome-badge flex h-9 w-9 items-center justify-center rounded-lg p-1">
            <img
              :src="logoMark"
              alt="eBlackjack e21 Logo"
              draggable="false"
              class="h-full w-full object-contain"
            />
          </div>
          <div class="hidden sm:block">
            <h1 class="brand-wordmark text-[17px] font-bold leading-tight">
              <span class="font-medium">e</span>Blackjack
            </h1>
            <p class="text-[11px] text-white/50 leading-tight">
              {{ t('app.brandSubtitle', { count: mp.activeLounge.defaultDeckCount }) }} ·
              {{ mp.activeLounge.defaultDealerHitsSoft17 ? 'H17' : 'S17' }}
            </p>
          </div>
        </div>

        <!-- Lounge Rules Pill -->
        <div
          class="hidden lg:flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 px-2.5 py-1.5 text-xs text-[#f0d28c]"
        >
          <span class="font-semibold">{{ t(mp.activeLounge.nameKey) }}</span>
          <span class="tabular-nums text-[10px] text-white/55">
            ${{ mp.activeLounge.minBet }}–${{ mp.activeLounge.maxBet.toLocaleString('en-US') }}
          </span>
        </div>

        <!-- Click-to-Copy Room Code Badge -->
        <button
          v-if="roomCodeFormatted"
          id="btn-copy-room-code"
          type="button"
          class="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-mono font-bold tracking-wider transition cursor-pointer"
          :class="
            codeCopied
              ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200'
              : 'border-[#d9b466]/45 bg-[#d9b466]/12 text-[#f4da9c] hover:border-[#d9b466]/80 hover:bg-[#d9b466]/20'
          "
          :title="codeCopied ? t('mp.codeCopied') : t('mp.copyCode')"
          @click="copyRoomCode"
        >
          <span>{{ roomCodeFormatted }}</span>
          <span class="font-sans text-[10px] font-semibold opacity-85">
            {{ codeCopied ? `✓ ${t('mp.codeCopied')}` : t('mp.copyCode') }}
          </span>
        </button>

        <!-- Leave Room -->
        <button
          id="btn-leave-mp-room"
          type="button"
          class="rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-white/85 transition hover:border-[#d9b466]/55 hover:bg-white/[0.1] hover:text-white cursor-pointer"
          @click="mp.leaveRoom()"
        >
          ← {{ t('mp.leaveRoom') }}
        </button>
      </div>

      <!-- Right: Status Pill + Bankroll/Rebuy + Scoreboard + Ping + Sound -->
      <div class="flex items-center gap-2 shrink-0">
        <!-- Reconnecting / Error Pill -->
        <div
          v-if="mp.reconnecting"
          class="flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-200"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-amber-300 animate-pulse" />
          <span>{{ t('mp.reconnecting') }}</span>
        </div>
        <div
          v-else-if="mp.errorMessage"
          role="alert"
          class="flex items-center gap-1.5 rounded-lg border border-red-400/45 bg-red-500/20 px-2.5 py-1 text-[11px] font-medium text-red-200 max-w-[230px]"
        >
          <span class="truncate">{{ mp.errorMessage }}</span>
          <button
            type="button"
            class="shrink-0 text-red-200/75 hover:text-white cursor-pointer"
            :aria-label="t('settings.close')"
            @click="mp.clearError()"
          >
            ✕
          </button>
        </div>

        <!-- Bankroll Pill + Inline Rebuy CTA -->
        <div
          class="flex items-center gap-2 rounded-xl border border-[#d9b466]/35 bg-black/35 px-3 py-1.5"
        >
          <span class="hidden md:inline text-[11px] uppercase tracking-wider text-[#d9b466]/80">
            {{ t('topbar.bankroll') }}
          </span>
          <span class="tabular-nums text-sm sm:text-base font-bold text-[#f7e7ba]">
            ${{ availableLocalBalance.toLocaleString('en-US') }}
          </span>
          <button
            v-if="mp.canRebuy"
            id="btn-mp-rebuy"
            type="button"
            class="ml-0.5 rounded-md bg-[#d9b466] px-2 py-0.5 text-[11px] font-bold text-[#171207] transition hover:bg-[#f0d28c] cursor-pointer"
            @click="mp.rebuy()"
          >
            {{ t('mp.rebuy') }}
          </button>
        </div>

        <!-- Scoreboard Popover Trigger -->
        <div ref="scoreboardContainerRef" class="relative">
          <button
            id="btn-mp-scoreboard"
            type="button"
            class="flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-xs font-semibold text-white/85 transition hover:border-[#d9b466]/45 hover:bg-white/[0.08] hover:text-white cursor-pointer"
            :class="scoreboardOpen ? 'border-[#d9b466]/55 bg-[#d9b466]/15 text-[#f4da9c]' : ''"
            :title="t('mp.scoreboardTitle')"
            :aria-label="t('mp.scoreboardTitle')"
            :aria-expanded="scoreboardOpen"
            @click.stop="scoreboardOpen = !scoreboardOpen"
          >
            <svg
              class="h-4 w-4 text-[#d9b466]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M8 21h8" />
              <path d="M12 17v4" />
              <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
              <path d="M7 6H4v2a3 3 0 0 0 3 3" />
              <path d="M17 6h3v2a3 3 0 0 1-3 3" />
            </svg>
            <span class="tabular-nums text-[11px]">
              {{ mp.snapshot?.seats.length ?? 0 }}/{{ mp.snapshot?.maxSeats ?? 0 }}
            </span>
          </button>

          <ScoreboardPopover
            :open="scoreboardOpen"
            @close="scoreboardOpen = false"
          />
        </div>

        <!-- Ping Readout -->
        <div
          class="hidden sm:flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-black/30 px-2.5 text-[11px] font-medium text-white/75"
          title="Ping"
        >
          <span class="h-1.5 w-1.5 rounded-full" :class="pingToneClass" />
          <span class="tabular-nums">
            {{ mp.pingMs !== null ? `${mp.pingMs}ms` : '--ms' }}
          </span>
        </div>

        <!-- Sound Toggle -->
        <button
          id="btn-mp-sound"
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/80 transition hover:border-[#d9b466]/40 hover:bg-white/[0.08] hover:text-white cursor-pointer"
          :title="gameStore.settings.soundEnabled ? t('topbar.mute') : t('topbar.unmute')"
          :aria-label="gameStore.settings.soundEnabled ? t('topbar.mute') : t('topbar.unmute')"
          @click="toggleSound"
        >
          <svg
            v-if="gameStore.settings.soundEnabled"
            class="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
          <svg
            v-else
            class="h-4 w-4 opacity-55"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
        </button>
      </div>
    </header>

    <!-- Shuffle Toast -->
    <Transition name="fade">
      <div
        v-if="shuffleToast"
        class="pointer-events-none fixed top-16 left-1/2 z-40 -translate-x-1/2 rounded-full border border-[#d9b466]/50 bg-black/75 px-4 py-1.5 text-xs font-medium text-[#f0d28c] shadow-xl backdrop-blur"
      >
        {{ t('table.reshuffledNotice', { count: mp.activeLounge.defaultDeckCount }) }}
      </div>
    </Transition>

    <!-- Main Felt Arena (Unassisted online table: zero strategy coach or count HUD) -->
    <main class="relative z-10 flex flex-1 min-h-0 flex-col items-center justify-between gap-2 overflow-y-auto overflow-x-hidden px-4 py-2 sm:py-3">
      <!-- Subtle urban chrome center-table logo watermark -->
      <img
        :src="logoMark"
        alt=""
        aria-hidden="true"
        draggable="false"
        class="pointer-events-none absolute top-[46%] left-1/2 -translate-x-1/2 -translate-y-1/2 h-[220px] w-[220px] sm:h-[260px] sm:w-[260px] select-none object-contain opacity-[0.07] mix-blend-screen"
      />

      <!-- Curved gold felt arc decoration -->
      <svg
        class="pointer-events-none absolute inset-x-0 top-[34%] -translate-y-1/2 mx-auto w-full max-w-4xl opacity-40"
        viewBox="0 0 900 150"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <path id="mp-felt-arc-path" d="M 70 36 Q 450 124 830 36" />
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
          <textPath href="#mp-felt-arc-path" startOffset="50%" text-anchor="middle">
            {{ ruleInscription }}
          </textPath>
        </text>
      </svg>

      <!-- Visual Dealer Shoe in upper-right corner -->
      <DealerShoe
        class="absolute top-3 right-5 z-10"
        :remaining="mp.snapshot?.shoeRemaining ?? 0"
        :total="mp.snapshot?.shoeSize ?? 312"
        :shuffling="shuffleToast"
      />

      <!-- Upper Arena: Dealer Hand + Status Banner + Countdown -->
      <section class="relative z-10 flex w-full flex-col items-center gap-1.5">
        <HandArea
          :label="t('table.dealer')"
          :cards="dealerDisplayCards"
          :is-dealer="true"
          :compact="false"
        />

        <div class="flex flex-wrap items-center justify-center gap-2 text-center">
          <div
            id="mp-table-status"
            class="rounded-full border border-[#d9b466]/25 bg-black/45 px-4 py-1 text-xs sm:text-sm font-medium text-[#f7f2e7] shadow-md backdrop-blur-sm"
            :class="mp.canAct ? 'border-[#d9b466]/70 text-[#f5dea4]' : ''"
          >
            {{ statusBannerText }}
          </div>

          <span
            v-if="mp.timeLeftSec !== null"
            id="mp-countdown-pill"
            class="tabular-nums rounded-full border px-2.5 py-1 text-xs font-bold shadow-md"
            :class="
              mp.timeLeftSec <= 5
                ? 'border-amber-400/70 bg-amber-500/25 text-amber-200 animate-pulse'
                : 'border-white/15 bg-black/50 text-white/85'
            "
          >
            {{ mp.timeLeftSec }}s
          </span>
        </div>

        <!-- Local Insurance Chip Stack Indicator -->
        <Transition name="fade">
          <div
            v-if="(mp.localSeat?.insuranceBet ?? 0) > 0"
            class="flex items-center gap-2 rounded-full border border-[#d9b466]/35 bg-black/35 px-3 py-1"
          >
            <ChipStack
              :amount="mp.localSeat!.insuranceBet"
              variant="insurance"
              size="sm"
              :show-label="false"
              :lounge-chips="mp.activeLounge.chips"
              :theme="mp.activeLounge.recommendedTheme"
            />
            <span class="text-xs text-[#f0d28c]">
              {{
                t('table.insuranceChipLabel', {
                  amount: mp.localSeat!.insuranceBet.toLocaleString('en-US')
                })
              }}
              <span
                v-if="mp.localSeat?.insuranceOutcome === 'won'"
                class="ml-1 font-semibold text-emerald-300"
              >
                {{ t('table.insuranceWonBadge') }}
              </span>
              <span
                v-else-if="mp.localSeat?.insuranceOutcome === 'lost'"
                class="ml-1 text-red-300"
              >
                {{ t('table.insuranceLostBadge') }}
              </span>
            </span>
          </div>
        </Transition>
      </section>

      <!-- Middle Arc: Other Human Friend Seats + Optional AI Seats -->
      <section
        v-if="mp.otherSeats.length > 0 || (mp.snapshot?.aiSeats.length ?? 0) > 0"
        class="relative z-10 flex w-full max-w-6xl flex-wrap items-start justify-center gap-3 px-2"
      >
        <FriendSeatCard
          v-for="seat in mp.otherSeats"
          :key="seat.seatId"
          :seat="seat"
          :is-host="seat.seatId === mp.snapshot?.hostSeatId"
          :is-active-turn="
            mp.snapshot?.phase === 'player-turns' &&
            mp.snapshot?.activeTurnSeatId === seat.seatId
          "
          :active-hand-index="mp.snapshot?.activeHandIndex ?? 0"
          :time-left-sec="mp.timeLeftSec"
          :emote="mp.activeEmotesBySeat[seat.seatId] ?? null"
          :phase="mp.snapshot?.phase"
        />

        <AiSeatCard
          v-for="ai in mp.snapshot?.aiSeats ?? []"
          :key="ai.seat"
          :seat="ai"
        />
      </section>

      <!-- Lower Spotlight: Local Seat + Side Bets + Busted Rebuy Prompt -->
      <section class="relative z-10 flex w-full flex-col items-center gap-1.5">
        <!-- Busted Rebuy Banner -->
        <div
          v-if="mp.canRebuy"
          class="flex items-center gap-3 rounded-full border border-[#d9b466]/55 bg-black/65 px-4 py-1.5 text-xs text-[#f7e7ba] shadow-lg backdrop-blur-sm"
        >
          <span>{{ t('mp.rebuyNeeded') }}</span>
          <button
            id="btn-mp-rebuy-banner"
            type="button"
            class="rounded-lg bg-[#d9b466] px-2.5 py-1 text-xs font-bold text-[#171207] transition hover:bg-[#f0d28c] cursor-pointer"
            @click="mp.rebuy()"
          >
            {{ t('mp.rebuy') }}
          </button>
        </div>

        <!-- Local Seat Status Pills & Floating Emote -->
        <div class="relative flex items-center justify-center gap-2">
          <Transition name="emote-float" mode="out-in">
            <div
              v-if="localEmote"
              :key="localEmote"
              class="pointer-events-none absolute -top-9 left-1/2 z-30 flex items-center justify-center rounded-full border border-[#d9b466]/55 bg-[#0c1016]/95 px-2.5 py-1 text-lg leading-none shadow-[0_8px_18px_rgba(0,0,0,0.6)]"
            >
              {{ EMOTE_GLYPHS[localEmote] }}
            </div>
          </Transition>

          <span
            v-if="mp.localSeat"
            class="flex items-center gap-1 rounded-full border border-white/12 bg-black/35 px-2.5 py-0.5 text-[11px] font-semibold text-white/85"
          >
            <span>{{ mp.localSeat.nickname }}</span>
            <span
              v-if="mp.isHost"
              class="text-[#f0d28c]"
              :title="t('mp.hostCrown')"
            >
              ★
            </span>
          </span>

          <span
            v-if="mp.localSeat?.status === 'spectating' && mp.localSeat.hands.length === 0"
            class="rounded-full border border-white/15 bg-black/45 px-2.5 py-0.5 text-[11px] font-medium text-white/70"
          >
            {{ t('mp.spectating') }}
          </span>

          <span
            v-else-if="isBetOrRoundOver && mp.localSeat?.ready"
            class="rounded-full border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200"
          >
            ✓ {{ t('mp.ready') }}
          </span>
        </div>

        <!-- Flanking Side Bets & Local HandArea(s) -->
        <div class="flex w-full flex-wrap items-end justify-center gap-4 sm:gap-8">
          <!-- Left Side Bet: Perfect Pairs -->
          <div
            v-if="!isSplitMode"
            class="hidden sm:flex flex-col items-center gap-1.5 self-end pb-4"
          >
            <div class="relative flex flex-col items-center">
              <button
                id="btn-mp-sidebet-pp"
                type="button"
                :disabled="!mp.canBet"
                class="flex h-16 w-16 flex-col items-center justify-center rounded-full border transition cursor-pointer disabled:cursor-default"
                :class="
                  ppSettlement?.won
                    ? 'border-emerald-300 bg-emerald-500/20 text-emerald-100 shadow-[0_0_20px_rgba(52,211,153,0.45)]'
                    : (mp.localSeat?.stagedSideBets.perfectPairs ?? 0) > 0
                      ? 'border-[#d9b466] bg-[#d9b466]/15 text-[#f7e7ba]'
                      : 'border-dashed border-[#d9b466]/40 bg-black/20 text-[#d9b466]/80 hover:border-[#d9b466]/80 hover:bg-black/35'
                "
                @click="mp.canBet && mp.toggleSideBet('perfectPairs', 'add')"
                @contextmenu.prevent="mp.canBet && mp.toggleSideBet('perfectPairs', 'clear')"
              >
                <span class="text-[9px] font-bold uppercase tracking-wider leading-tight">PP</span>
                <span
                  v-if="
                    mp.canBet
                      ? (mp.localSeat?.stagedSideBets.perfectPairs ?? 0) > 0
                      : (ppSettlement?.bet ?? 0) > 0
                  "
                  class="tabular-nums text-xs font-bold text-[#f7e7ba]"
                >
                  ${{
                    mp.canBet
                      ? mp.localSeat?.stagedSideBets.perfectPairs
                      : ppSettlement?.bet
                  }}
                </span>
                <span v-else class="text-[9px] text-white/50">25:1</span>
              </button>

              <button
                v-if="mp.canBet && (mp.localSeat?.stagedSideBets.perfectPairs ?? 0) > 0"
                type="button"
                class="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-white/25 bg-black/80 text-[10px] text-white/80 hover:bg-red-600 hover:text-white cursor-pointer"
                :aria-label="t('sidebet.clearAria')"
                @click.stop="mp.toggleSideBet('perfectPairs', 'clear')"
              >
                ✕
              </button>
            </div>
            <span class="text-[10px] font-medium text-white/60">
              {{ t('sidebet.perfectPairs') }}
            </span>
            <span
              v-if="ppSettlement?.won"
              class="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-200"
            >
              {{ t(getSideBetOutcomeKey(ppSettlement.kind)) }} +${{
                ppSettlement.payout - ppSettlement.bet
              }}
            </span>
          </div>

          <!-- Local Player Hands (1 or 2 split hands) -->
          <template v-if="(mp.localSeat?.hands.length ?? 0) > 0">
            <HandArea
              v-for="(hand, idx) in mp.localSeat!.hands"
              :key="hand.id"
              :label="
                isSplitMode
                  ? t('table.handNumber', { index: idx + 1 })
                  : mp.localSeat?.nickname || t('table.player')
              "
              :cards="toDisplayCards(hand.cards)"
              :bet="hand.bet"
              :is-split="hand.isSplit"
              :is-doubled="hand.isDoubled"
              :is-active="
                mp.snapshot?.phase === 'player-turns' &&
                mp.snapshot?.activeTurnSeatId === mp.localSeat?.seatId &&
                mp.snapshot?.activeHandIndex === idx
              "
              :outcome="hand.outcome"
              :payout="hand.payout"
              :compact="isSplitMode"
              :show-dual-soft="mp.canAct && !hand.isStood"
              :lounge-chips="mp.activeLounge.chips"
              :theme="mp.activeLounge.recommendedTheme"
            />
          </template>

          <HandArea
            v-else
            :label="mp.localSeat?.nickname || t('table.player')"
            :cards="[]"
            :bet="mp.localSeat?.stagedBet ?? 0"
            :lounge-chips="mp.activeLounge.chips"
            :theme="mp.activeLounge.recommendedTheme"
          />

          <!-- Right Side Bet: 21+3 -->
          <div
            v-if="!isSplitMode"
            class="hidden sm:flex flex-col items-center gap-1.5 self-end pb-4"
          >
            <div class="relative flex flex-col items-center">
              <button
                id="btn-mp-sidebet-213"
                type="button"
                :disabled="!mp.canBet"
                class="flex h-16 w-16 flex-col items-center justify-center rounded-full border transition cursor-pointer disabled:cursor-default"
                :class="
                  t21Settlement?.won
                    ? 'border-emerald-300 bg-emerald-500/20 text-emerald-100 shadow-[0_0_20px_rgba(52,211,153,0.45)]'
                    : (mp.localSeat?.stagedSideBets.twentyOnePlusThree ?? 0) > 0
                      ? 'border-[#d9b466] bg-[#d9b466]/15 text-[#f7e7ba]'
                      : 'border-dashed border-[#d9b466]/40 bg-black/20 text-[#d9b466]/80 hover:border-[#d9b466]/80 hover:bg-black/35'
                "
                @click="mp.canBet && mp.toggleSideBet('twentyOnePlusThree', 'add')"
                @contextmenu.prevent="
                  mp.canBet && mp.toggleSideBet('twentyOnePlusThree', 'clear')
                "
              >
                <span class="text-[9px] font-bold uppercase tracking-wider leading-tight">21+3</span>
                <span
                  v-if="
                    mp.canBet
                      ? (mp.localSeat?.stagedSideBets.twentyOnePlusThree ?? 0) > 0
                      : (t21Settlement?.bet ?? 0) > 0
                  "
                  class="tabular-nums text-xs font-bold text-[#f7e7ba]"
                >
                  ${{
                    mp.canBet
                      ? mp.localSeat?.stagedSideBets.twentyOnePlusThree
                      : t21Settlement?.bet
                  }}
                </span>
                <span v-else class="text-[9px] text-white/50">100:1</span>
              </button>

              <button
                v-if="mp.canBet && (mp.localSeat?.stagedSideBets.twentyOnePlusThree ?? 0) > 0"
                type="button"
                class="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-white/25 bg-black/80 text-[10px] text-white/80 hover:bg-red-600 hover:text-white cursor-pointer"
                :aria-label="t('sidebet.clearAria')"
                @click.stop="mp.toggleSideBet('twentyOnePlusThree', 'clear')"
              >
                ✕
              </button>
            </div>
            <span class="text-[10px] font-medium text-white/60">
              {{ t('sidebet.twentyOnePlusThree') }}
            </span>
            <span
              v-if="t21Settlement?.won"
              class="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-200"
            >
              {{ t(getSideBetOutcomeKey(t21Settlement.kind)) }} +${{
                t21Settlement.payout - t21Settlement.bet
              }}
            </span>
          </div>
        </div>
      </section>
    </main>

    <!-- Collapsible Room Chat Drawer -->
    <RoomChatDrawer />

    <!-- Fixed-Height Bottom Controls Rail (90px) -->
    <footer
      id="mp-table-footer"
      class="table-panel relative z-20 flex h-[90px] shrink-0 items-center justify-between gap-3 border-x-0 border-b-0 px-3 sm:px-5"
    >
      <!-- Persistent Social Controls: Emote Bar + Chat Toggle -->
      <div class="flex items-center gap-2 shrink-0">
        <EmoteBar />

        <button
          id="btn-mp-chat-toggle"
          type="button"
          class="relative flex h-10 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition cursor-pointer"
          :class="
            mp.chatOpen
              ? 'border-[#d9b466]/65 bg-[#d9b466]/18 text-[#f4da9c]'
              : 'border-white/12 bg-black/35 text-white/85 hover:border-[#d9b466]/45 hover:bg-white/[0.08]'
          "
          :title="t('mp.openChat')"
          :aria-label="t('mp.openChat')"
          :aria-expanded="mp.chatOpen"
          @click="mp.setChatOpen(!mp.chatOpen)"
        >
          <svg
            class="h-4 w-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span class="hidden xl:inline">{{ t('mp.openChat') }}</span>
          <span
            v-if="mp.unreadChatCount > 0"
            id="mp-chat-unread"
            class="tabular-nums -mr-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#d9b466] px-1 text-[10px] font-bold text-[#171207]"
          >
            {{ mp.unreadChatCount }}
          </span>
        </button>
      </div>

      <!-- Context-Sensitive Betting / Insurance / Action Rail -->
      <div class="flex flex-1 min-w-0 items-center justify-end">
        <Transition name="rail-swap" mode="out-in">
          <!-- Betting / Round-Over Controls -->
          <div
            v-if="isBetOrRoundOver"
            key="mp-betting"
            class="flex flex-nowrap items-center justify-end gap-2.5 sm:gap-3.5"
          >
            <!-- Bet Readout + Limits -->
            <div class="hidden md:block rounded-xl border border-white/10 bg-black/30 px-3 py-1.5 text-left min-w-[100px]">
              <div class="text-[10px] uppercase tracking-[0.14em] text-white/50 leading-tight">
                {{ isRoundOver ? t('bet.lastBet') : t('bet.currentBet') }}
              </div>
              <div class="tabular-nums text-sm font-bold text-[#f0d28c] leading-tight">
                ${{ displayBet.toLocaleString('en-US') }}
              </div>
              <div class="tabular-nums text-[9px] text-white/40 leading-tight">
                {{
                  t('bet.tableLimits', {
                    min: mp.activeLounge.minBet.toLocaleString('en-US'),
                    max: mp.activeLounge.maxBet.toLocaleString('en-US')
                  })
                }}
              </div>
            </div>

            <!-- Bet Modifiers -->
            <div class="flex items-center gap-1">
              <button
                id="btn-mp-clear-bet"
                type="button"
                class="rounded-lg border border-white/12 bg-white/[0.04] px-2 py-1.5 text-[11px] font-medium text-white/80 transition hover:bg-white/[0.1] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                :disabled="!canClearBet"
                @click="mp.clearBet()"
              >
                {{ t('bet.clear') }}
              </button>

              <button
                v-if="mp.lastBetAmount > 0 && !isRoundOver && (mp.localSeat?.stagedBet ?? 0) === 0"
                id="btn-mp-rebet"
                type="button"
                class="rounded-lg border border-white/12 bg-white/[0.04] px-2 py-1.5 text-[11px] font-medium text-white/80 transition hover:bg-white/[0.1] disabled:opacity-35 cursor-pointer"
                :disabled="!canRebet"
                @click="mp.rebet()"
              >
                {{ t('bet.repeat') }}
              </button>

              <button
                id="btn-mp-double-bet"
                type="button"
                class="rounded-lg border border-white/12 bg-white/[0.04] px-2 py-1.5 text-[11px] font-medium text-white/80 transition hover:bg-white/[0.1] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                :disabled="!canDoubleBet"
                @click="mp.doubleBet()"
              >
                {{ t('bet.doubleBet') }}
              </button>

              <button
                id="btn-mp-all-in"
                type="button"
                class="rounded-lg border border-[#d9b466]/30 bg-[#d9b466]/10 px-2 py-1.5 text-[11px] font-medium text-[#f0d28c] transition hover:bg-[#d9b466]/20 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                :disabled="!canAllIn"
                @click="mp.allIn()"
              >
                {{ t('bet.allIn') }}
              </button>
            </div>

            <!-- Lounge Chips -->
            <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                v-for="chipValue in mp.activeLounge.chips"
                :key="chipValue"
                :id="`btn-mp-chip-${chipValue}`"
                type="button"
                class="casino-chip flex items-center justify-center p-0 border-0 bg-transparent cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                :title="formatChipLabel(chipValue)"
                :aria-label="formatChipLabel(chipValue)"
                :disabled="!canAddChip(chipValue)"
                @click="mp.addChip(chipValue)"
              >
                <CasinoChip
                  :value="chipValue"
                  :theme="mp.activeLounge.recommendedTheme"
                  :size="48"
                  interactive
                />
              </button>
            </div>

            <!-- Ready / Unready Toggle CTA -->
            <button
              id="btn-mp-ready"
              type="button"
              :disabled="isReadyToggleDisabled"
              :title="mp.localSeat?.ready ? t('mp.unready') : t('mp.ready')"
              class="flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold tracking-wide transition active:scale-[0.98] disabled:opacity-35 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
              :class="
                mp.localSeat?.ready
                  ? 'border border-emerald-400/60 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
                  : 'bg-gradient-to-b from-[#e7c578] to-[#b88c38] text-[#1a1306] shadow-[0_8px_22px_rgba(217,180,102,0.32)] hover:brightness-110'
              "
              @click="mp.toggleReady()"
            >
              <span>{{ mp.localSeat?.ready ? `✓ ${t('mp.ready')}` : t('mp.ready') }}</span>
            </button>
          </div>

          <!-- Insurance Decision Rail -->
          <div
            v-else-if="mp.snapshot?.phase === 'insurance'"
            key="mp-insurance"
            class="flex flex-nowrap items-center justify-end gap-3"
          >
            <template v-if="mp.allowInsurance">
              <div class="text-xs sm:text-sm text-white/85 whitespace-nowrap">
                {{ t('action.insurancePrompt') }} —
                <span class="tabular-nums font-bold text-[#f0d28c]">
                  ${{ insuranceCost.toLocaleString('en-US') }}
                </span>
              </div>
              <button
                id="btn-mp-insurance-yes"
                type="button"
                class="whitespace-nowrap rounded-xl bg-gradient-to-b from-[#e7c578] to-[#b88c38] px-4 py-2 text-xs sm:text-sm font-bold text-[#1a1306] shadow-lg transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
                @click="mp.chooseInsurance(true)"
              >
                {{ t('action.takeInsurance') }}
              </button>
              <button
                id="btn-mp-insurance-no"
                type="button"
                class="whitespace-nowrap rounded-xl border border-white/20 bg-white/[0.08] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition hover:bg-white/[0.15] active:scale-[0.98] cursor-pointer"
                @click="mp.chooseInsurance(false)"
              >
                {{ t('action.declineInsurance') }}
              </button>
            </template>
            <div
              v-else
              class="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#f0d28c]"
            >
              <span class="inline-block h-2 w-2 rounded-full bg-[#d9b466] animate-pulse" />
              <span>{{ t('action.insurancePrompt') }}</span>
            </div>
          </div>

          <!-- Active Local Player Turn Action Rail -->
          <div
            v-else-if="mp.snapshot?.phase === 'player-turns' && mp.canAct"
            key="mp-actions"
            class="flex flex-nowrap items-center justify-end gap-2 sm:gap-2.5"
          >
            <button
              id="btn-mp-hit"
              type="button"
              class="flex items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-700 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-[0_8px_20px_rgba(16,185,129,0.28)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              :disabled="!mp.allowHit"
              @click="mp.hit()"
            >
              <span>{{ t('action.hit') }}</span>
              <kbd class="rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-semibold text-white/90">
                H
              </kbd>
            </button>

            <button
              id="btn-mp-stand"
              type="button"
              class="flex items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-b from-stone-200 to-stone-300 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-stone-900 shadow-lg transition hover:brightness-105 active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              :disabled="!mp.allowStand"
              @click="mp.stand()"
            >
              <span>{{ t('action.stand') }}</span>
              <kbd class="rounded bg-black/15 px-1.5 py-0.5 text-[10px] font-semibold text-stone-800">
                S
              </kbd>
            </button>

            <button
              id="btn-mp-double"
              type="button"
              class="flex items-center gap-2 whitespace-nowrap rounded-xl border border-[#d9b466]/55 bg-[#d9b466]/15 px-4 py-2.5 text-xs sm:text-sm font-bold text-[#f4da9c] transition hover:bg-[#d9b466]/25 active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              :disabled="!mp.allowDouble"
              @click="mp.doubleDown()"
            >
              <span>{{ t('action.double') }}</span>
              <kbd class="rounded bg-black/30 px-1.5 py-0.5 text-[10px] font-semibold text-[#f4da9c]/90">
                D
              </kbd>
            </button>

            <button
              id="btn-mp-split"
              type="button"
              class="flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-white/[0.07] px-4 py-2.5 text-xs sm:text-sm font-bold text-white transition hover:bg-white/[0.14] active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              :disabled="!mp.allowSplit"
              @click="mp.split()"
            >
              <span>{{ t('action.split') }}</span>
              <kbd class="rounded bg-black/30 px-1.5 py-0.5 text-[10px] font-semibold text-white/80">
                P
              </kbd>
            </button>
          </div>

          <!-- Waiting Status (Other player's turn / AI / Dealer) -->
          <div
            v-else
            key="mp-waiting"
            class="flex items-center gap-2.5 text-xs sm:text-sm font-medium tracking-wide text-[#f0d28c]"
          >
            <span class="inline-block h-2 w-2 rounded-full bg-[#d9b466] animate-pulse" />
            <span>{{ statusBannerText }}</span>
          </div>
        </Transition>
      </div>
    </footer>
  </div>
</template>
