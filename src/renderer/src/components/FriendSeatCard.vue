<script setup lang="ts">
import { computed } from 'vue'
import { evaluateHand } from '@shared/engine/hand'
import type {
  EmoteId,
  MpRoomPhase,
  PublicCard,
  PublicPlayerHand,
  PublicPlayerSeat
} from '@shared/multiplayer/protocol'
import type { Card, HandOutcome, Suit } from '@shared/types'
import { useI18n } from '@renderer/composables/useI18n'
import { EMOTE_GLYPHS } from './EmoteBar.vue'
import SuitIcon from './SuitIcon.vue'

const props = withDefaults(
  defineProps<{
    seat: PublicPlayerSeat
    isHost?: boolean
    isActiveTurn?: boolean
    activeHandIndex?: number
    timeLeftSec?: number | null
    emote?: EmoteId | null
    phase?: MpRoomPhase
  }>(),
  {
    isHost: false,
    isActiveTurn: false,
    activeHandIndex: 0,
    timeLeftSec: null,
    emote: null,
    phase: 'betting'
  }
)

const { t } = useI18n()

const AVATAR_TONES = [
  'border-emerald-400/50 bg-emerald-500/20 text-emerald-100',
  'border-amber-300/50 bg-amber-500/20 text-amber-100',
  'border-sky-400/50 bg-sky-500/20 text-sky-100',
  'border-rose-400/50 bg-rose-500/20 text-rose-100'
] as const

const initials = computed(() => {
  const parts = props.seat.nickname.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  const clean = props.seat.nickname.replace(/\s+/g, '')
  return (clean.slice(0, 2) || '?').toUpperCase()
})

const avatarClass = computed(
  () => AVATAR_TONES[Math.abs(props.seat.seatIndex) % AVATAR_TONES.length]
)

const isSplit = computed(() => props.seat.hands.length > 1)

const totalStagedSideBets = computed(
  () =>
    Math.max(0, props.seat.stagedSideBets.perfectPairs) +
    Math.max(0, props.seat.stagedSideBets.twentyOnePlusThree)
)

const wonSideBets = computed(() => props.seat.sideBetResults.filter((r) => r.won))

function isRedSuit(suit: Suit): boolean {
  return suit === 'hearts' || suit === 'diamonds'
}

function isVisibleCard(card: PublicCard): card is Card {
  return card.faceUp && card.rank !== undefined && card.suit !== undefined
}

function evaluatePublicHand(hand: PublicPlayerHand) {
  const visible = hand.cards.filter(isVisibleCard)
  if (visible.length === 0) return null
  return evaluateHand(visible, { countHidden: false, isSplit: hand.isSplit })
}

function outcomePill(outcome: HandOutcome): { text: string; classes: string } | null {
  switch (outcome) {
    case 'blackjack':
      return { text: t('hand.outcome.blackjack'), classes: 'bg-[#d9b466] text-[#171207]' }
    case 'win':
      return { text: t('hand.outcome.win'), classes: 'bg-emerald-500/85 text-emerald-950' }
    case 'push':
      return { text: t('hand.outcome.push'), classes: 'bg-stone-200/90 text-stone-900' }
    case 'bust':
      return { text: t('hand.outcome.bust'), classes: 'bg-red-600/90 text-white' }
    case 'lose':
      return { text: t('hand.outcome.lose'), classes: 'bg-red-900/85 text-red-100' }
    default:
      return null
  }
}

const isUrgentTurn = computed(
  () =>
    props.isActiveTurn &&
    props.timeLeftSec !== null &&
    props.timeLeftSec !== undefined &&
    props.timeLeftSec <= 5
)
</script>

<template>
  <div
    :id="`friend-seat-${seat.seatId}`"
    class="relative rounded-xl border bg-[#0a0c0f]/84 px-3 py-2 text-xs text-slate-100 shadow-lg backdrop-blur-md transition-all duration-200"
    :class="[
      isSplit ? 'w-[228px]' : 'w-[192px]',
      !seat.connected ? 'opacity-72 border-red-400/30' : '',
      isActiveTurn
        ? 'border-[#d9b466] shadow-[0_0_24px_rgba(217,180,102,0.36)] -translate-y-0.5'
        : seat.connected
          ? 'border-white/12'
          : ''
    ]"
  >
    <!-- Active Turn Pulse Ring -->
    <div
      v-if="isActiveTurn"
      class="pointer-events-none absolute -inset-[3px] rounded-[14px] border-2 animate-pulse"
      :class="isUrgentTurn ? 'border-amber-400/85' : 'border-[#d9b466]/65'"
      aria-hidden="true"
    />

    <!-- Floating Animated Emote Pill -->
    <Transition name="emote-float" mode="out-in">
      <div
        v-if="emote"
        :key="emote"
        class="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-30 flex items-center justify-center rounded-full border border-[#d9b466]/55 bg-[#0c1016]/95 px-2.5 py-1 text-lg leading-none shadow-[0_8px_18px_rgba(0,0,0,0.6)]"
      >
        {{ EMOTE_GLYPHS[emote] }}
      </div>
    </Transition>

    <!-- Header: Avatar + Nickname + Host/Status + Bankroll -->
    <div class="flex items-start justify-between gap-2">
      <div class="flex items-center gap-2 min-w-0">
        <div class="relative shrink-0">
          <div
            class="flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-bold"
            :class="avatarClass"
          >
            {{ initials }}
          </div>
          <span
            class="absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full border border-[#0a0c0f]"
            :class="seat.connected ? 'bg-emerald-400' : 'bg-red-400'"
            aria-hidden="true"
          />
        </div>

        <div class="min-w-0">
          <div class="flex items-center gap-1 min-w-0">
            <span class="truncate text-xs font-semibold text-white leading-tight">
              {{ seat.nickname }}
            </span>
            <span
              v-if="isHost"
              class="shrink-0 text-[11px] leading-none text-[#f0d28c]"
              :title="t('mp.hostCrown')"
              :aria-label="t('mp.hostCrown')"
            >
              ★
            </span>
          </div>
          <div class="tabular-nums text-[10px] text-white/55 leading-tight">
            ${{ seat.bankroll.toLocaleString('en-US') }}
          </div>
        </div>
      </div>

      <!-- Status Pill (Offline / Turn Countdown / Ready / Spectating) -->
      <span
        v-if="!seat.connected"
        class="shrink-0 rounded-md border border-red-400/35 bg-red-950/80 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-red-200"
      >
        {{ t('mp.disconnectedTag') }}
      </span>
      <span
        v-else-if="isActiveTurn && timeLeftSec !== null && timeLeftSec !== undefined"
        class="tabular-nums shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold"
        :class="
          isUrgentTurn
            ? 'bg-amber-500 text-amber-950'
            : 'bg-[#d9b466] text-[#171207]'
        "
      >
        {{ timeLeftSec }}s
      </span>
      <span
        v-else-if="(phase === 'betting' || phase === 'round-over') && seat.ready"
        class="shrink-0 rounded-md border border-emerald-400/40 bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-200"
      >
        ✓ {{ t('mp.ready') }}
      </span>
      <span
        v-else-if="seat.status === 'spectating' && seat.hands.length === 0"
        class="shrink-0 rounded-md border border-white/15 bg-white/8 px-1.5 py-0.5 text-[9px] font-medium text-white/65"
      >
        {{ t('mp.spectating') }}
      </span>
    </div>

    <!-- Active / Settled Hands (1 or 2 split hands) -->
    <div
      v-if="seat.hands.length > 0"
      class="mt-2 grid gap-2"
      :class="isSplit ? 'grid-cols-2' : 'grid-cols-1'"
    >
      <div
        v-for="(hand, handIdx) in seat.hands"
        :key="hand.id"
        class="rounded-lg border transition-colors"
        :class="
          isActiveTurn && isSplit && activeHandIndex === handIdx
            ? 'px-1.5 py-1 border-[#d9b466]/65 bg-[#d9b466]/10'
            : isSplit
              ? 'px-1.5 py-1 border-white/8 bg-black/25'
              : 'border-transparent bg-transparent'
        "
      >
        <div class="flex items-center justify-between gap-1.5">
          <TransitionGroup name="mini-card-deal" tag="div" class="flex items-center">
            <template v-for="(card, cIdx) in hand.cards" :key="card.id">
              <div
                v-if="isVisibleCard(card)"
                class="relative flex h-11 w-7 flex-col items-start justify-between rounded-[5px] border border-black/25 bg-[#f4f6fa] p-0.5 shadow"
                :style="{
                  marginLeft: cIdx === 0 ? '0px' : isSplit ? '-14px' : '-10px',
                  zIndex: cIdx + 1
                }"
              >
                <span
                  class="card-rank-font text-[9px] font-bold leading-none"
                  :class="isRedSuit(card.suit) ? 'text-[#c8233c]' : 'text-[#0e1217]'"
                >
                  {{ card.rank }}
                </span>
                <SuitIcon
                  :suit="card.suit"
                  class="h-3 w-3 self-center"
                  :class="isRedSuit(card.suit) ? 'text-[#c8233c]' : 'text-[#0e1217]'"
                />
              </div>
              <div
                v-else
                class="relative h-11 w-7 rounded-[5px] border border-[#eef1f5]/75 bg-[#0a0c0f] p-0.5 shadow"
                :style="{
                  marginLeft: cIdx === 0 ? '0px' : isSplit ? '-14px' : '-10px',
                  zIndex: cIdx + 1
                }"
              >
                <div class="h-full w-full rounded-[3px] card-back-pattern" />
              </div>
            </template>
          </TransitionGroup>

          <div class="flex flex-col items-end gap-0.5 shrink-0">
            <span
              v-if="evaluatePublicHand(hand)"
              class="tabular-nums rounded-full border border-white/15 bg-black/55 px-1.5 py-0.5 text-[10px] font-bold text-white leading-none"
            >
              {{ evaluatePublicHand(hand)?.total }}
            </span>
            <span class="tabular-nums text-[9px] font-semibold text-[#f0d28c]/90">
              ${{ hand.bet.toLocaleString('en-US') }}
            </span>
          </div>
        </div>

        <div
          v-if="outcomePill(hand.outcome) || hand.isDoubled"
          class="mt-1 flex items-center justify-between gap-1"
        >
          <span
            v-if="outcomePill(hand.outcome)"
            class="rounded-full px-1.5 py-0.5 text-[9px] font-bold tracking-wide leading-none"
            :class="outcomePill(hand.outcome)?.classes"
          >
            {{ outcomePill(hand.outcome)?.text }}
          </span>
          <span
            v-if="hand.isDoubled"
            class="rounded bg-[#d9b466]/15 px-1 py-0.5 text-[9px] font-bold text-[#f0d28c] leading-none"
          >
            2x
          </span>
        </div>
      </div>
    </div>

    <!-- Betting / Staged Wager Pill when no cards dealt yet -->
    <div v-else class="mt-2 flex items-center justify-between gap-2">
      <div class="flex items-center gap-1.5">
        <span
          v-if="seat.stagedBet > 0"
          class="tabular-nums rounded-md border border-[#d9b466]/40 bg-[#d9b466]/12 px-2 py-0.5 text-[10px] font-bold text-[#f4da9c]"
        >
          ${{ seat.stagedBet.toLocaleString('en-US') }}
        </span>
        <span
          v-else
          class="rounded-md bg-white/5 px-2 py-0.5 text-[10px] text-white/40"
        >
          —
        </span>
        <span
          v-if="totalStagedSideBets > 0"
          class="tabular-nums rounded-md border border-white/15 bg-black/35 px-1.5 py-0.5 text-[9px] font-semibold text-white/75"
        >
          +${{ totalStagedSideBets.toLocaleString('en-US') }}
        </span>
      </div>
    </div>

    <!-- Optional Insurance / Won Side-Bet Footer Tags -->
    <div
      v-if="seat.insuranceBet > 0 || wonSideBets.length > 0"
      class="mt-1.5 flex flex-wrap items-center gap-1 border-t border-white/8 pt-1"
    >
      <span
        v-if="seat.insuranceBet > 0"
        class="tabular-nums rounded px-1.5 py-0.5 text-[9px] font-semibold"
        :class="
          seat.insuranceOutcome === 'won'
            ? 'bg-emerald-500/20 text-emerald-200'
            : seat.insuranceOutcome === 'lost'
              ? 'bg-red-900/50 text-red-200'
              : 'bg-amber-500/15 text-[#f0d28c]'
        "
      >
        ${{ seat.insuranceBet }} INS
      </span>
      <span
        v-for="sb in wonSideBets"
        :key="sb.type"
        class="tabular-nums rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-200"
      >
        {{ sb.type === 'perfectPairs' ? 'PP' : '21+3' }} +${{ sb.payout - sb.bet }}
      </span>
    </div>
  </div>
</template>
