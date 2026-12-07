import { createShoe, drawFromShoe, getCutCardThreshold } from '../engine/deck'
import { evaluateHand } from '../engine/hand'
import { getLoungeDefinition } from '../engine/lounges'
import { settleSideBets } from '../engine/sideBets'
import { createIdleAiSeats, decideAiAction, settleAiSeat } from '../engine/tablemates'
import type {
  AiSeatState,
  Card,
  HandOutcome,
  LoungeId,
  PlayerHand,
  SideBetSettlement,
  SideBetType,
  SideBetWagers
} from '../types'
import {
  EMOTE_IDS,
  MAX_CHAT_HISTORY,
  MAX_CHAT_LENGTH,
  type ChatMessage,
  type EmoteId,
  type MpPlayerAction,
  type MpRoomPhase,
  type MultiplayerErrorCode,
  type PublicCard,
  type PublicPlayerHand,
  type PublicPlayerSeat,
  type PublicRoomSnapshot,
  type RoomEvent,
  type RoomSoundKind,
  type ScoreboardEntry,
  sanitizeNickname
} from './protocol'

export const MAX_MP_SPLIT_HANDS = 2

export const MP_TIMERS = {
  bettingMs: 15_000,
  insuranceMs: 10_000,
  turnMs: 25_000,
  roundOverMs: 4_500,
  graceMs: 30_000,
  hostGraceMs: 15_000
} as const

export const MP_AI_STEP_MS = 450
export const MP_DEALER_STEP_MS = 550

const EMOTE_COOLDOWN_MS = 1_500
const CHAT_COOLDOWN_MS = 1_000
const MAX_STEP_ITERATIONS = 64

export interface RoomSeatInternal {
  seatId: string
  seatIndex: number
  nickname: string
  sessionToken: string
  connected: boolean
  disconnectDeadlineMs: number | null
  disconnectedAtMs: number | null
  pendingRemoval: boolean
  bankroll: number
  rebuys: number
  netProfit: number
  stagedBet: number
  stagedSideBets: SideBetWagers
  sideBetResults: SideBetSettlement[]
  hands: PlayerHand[]
  insuranceBet: number
  insuranceOutcome: 'none' | 'won' | 'lost'
  insuranceDecided: boolean
  ready: boolean
  status: 'active' | 'spectating'
  lastEmoteAtMs: number
  lastChatAtMs: number
}

export interface RoomInternalState {
  roomCode: string
  hostSeatId: string
  loungeId: LoungeId
  startingBankroll: number
  maxSeats: number
  fillWithAi: boolean
  phase: MpRoomPhase
  phaseDeadlineMs: number | null
  nextStepAtMs: number | null
  aiTurnCursor: number
  shoe: Card[]
  shoeSize: number
  reshuffledThisRound: boolean
  activeTurnSeatId: string | null
  activeHandIndex: number
  dealerCards: Card[]
  seats: RoomSeatInternal[]
  aiSeats: AiSeatState[]
  chat: ChatMessage[]
  lastActivityMs: number
}

export type EngineOkResult<T = RoomInternalState, Extra extends object = object> = {
  ok: true
  state: T
  events: RoomEvent[]
} & Extra

export type EngineErrorResult<T = RoomInternalState> = {
  ok: false
  state: T
  events: RoomEvent[]
  code: MultiplayerErrorCode
  message: string
}

export type EngineResult<T = RoomInternalState, Extra extends object = object> =
  | EngineOkResult<T, Extra>
  | EngineErrorResult<T>

export interface CreateRoomParams {
  roomCode: string
  hostNickname: string
  loungeId: LoungeId
  startingBankroll: number
  maxSeats: number
  fillWithAi: boolean
  nowMs: number
  rng?: () => number
}

export interface JoinRoomParams {
  nickname: string
  nowMs: number
  sessionToken?: string
}

export type StageBetAction =
  | { type: 'add'; amount: number }
  | { type: 'set'; amount: number }
  | { type: 'clear' }

let uidCounter = 0

function nextUid(prefix: string): string {
  uidCounter += 1
  return `${prefix}-${uidCounter}`
}

function generateSessionToken(rng: () => number): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  const partA = Math.floor(rng() * 0xffffffff)
    .toString(16)
    .padStart(8, '0')
  const partB = Math.floor(rng() * 0xffffffff)
    .toString(16)
    .padStart(8, '0')
  uidCounter += 1
  return `tok-${partA}-${partB}-${uidCounter}`
}

function emptySideBets(): SideBetWagers {
  return { perfectPairs: 0, twentyOnePlusThree: 0 }
}

function sumSideBets(wagers: SideBetWagers): number {
  return Math.max(0, wagers.perfectPairs) + Math.max(0, wagers.twentyOnePlusThree)
}

function computeNetProfit(bankroll: number, startingBankroll: number, rebuys: number): number {
  return bankroll - startingBankroll * (1 + rebuys)
}

function soundEvent(sound: RoomSoundKind, seatId?: string): RoomEvent {
  return seatId !== undefined
    ? { id: nextUid('ev'), kind: 'sound', seatId, sound }
    : { id: nextUid('ev'), kind: 'sound', sound }
}

function emoteEvent(emote: EmoteId, seatId: string): RoomEvent {
  return { id: nextUid('ev'), kind: 'emote', seatId, emote }
}

function ok<Extra extends object = object>(
  state: RoomInternalState,
  events: RoomEvent[] = [],
  extra?: Extra
): EngineResult<RoomInternalState, Extra> {
  return {
    ok: true,
    state,
    events,
    ...(extra ?? ({} as Extra))
  } as EngineResult<RoomInternalState, Extra>
}

function fail<Extra extends object = object>(
  state: RoomInternalState,
  code: MultiplayerErrorCode,
  message: string
): EngineResult<RoomInternalState, Extra> {
  return {
    ok: false,
    state,
    events: [],
    code,
    message
  }
}

function cloneHand(hand: PlayerHand): PlayerHand {
  return {
    ...hand,
    cards: hand.cards.map((card) => ({ ...card }))
  }
}

function cloneSeat(seat: RoomSeatInternal): RoomSeatInternal {
  return {
    ...seat,
    stagedSideBets: { ...seat.stagedSideBets },
    sideBetResults: seat.sideBetResults.map((res) => ({ ...res })),
    hands: seat.hands.map(cloneHand)
  }
}

function cloneAiSeat(ai: AiSeatState): AiSeatState {
  return {
    ...ai,
    profile: { ...ai.profile },
    cards: ai.cards.map((card) => ({ ...card }))
  }
}

function cloneState(state: RoomInternalState): RoomInternalState {
  return {
    ...state,
    shoe: state.shoe.map((card) => ({ ...card })),
    dealerCards: state.dealerCards.map((card) => ({ ...card })),
    seats: state.seats.map(cloneSeat),
    aiSeats: state.aiSeats.map(cloneAiSeat),
    chat: state.chat.map((msg) => ({ ...msg }))
  }
}

function sortSeatsByIndex(seats: RoomSeatInternal[]): RoomSeatInternal[] {
  return [...seats].sort((a, b) => a.seatIndex - b.seatIndex)
}

function createSeatInternal(params: {
  seatIndex: number
  nickname: string
  startingBankroll: number
  status: 'active' | 'spectating'
  rng: () => number
}): RoomSeatInternal {
  return {
    seatId: nextUid('seat'),
    seatIndex: params.seatIndex,
    nickname: params.nickname,
    sessionToken: generateSessionToken(params.rng),
    connected: true,
    disconnectDeadlineMs: null,
    disconnectedAtMs: null,
    pendingRemoval: false,
    bankroll: params.startingBankroll,
    rebuys: 0,
    netProfit: 0,
    stagedBet: 0,
    stagedSideBets: emptySideBets(),
    sideBetResults: [],
    hands: [],
    insuranceBet: 0,
    insuranceOutcome: 'none',
    insuranceDecided: false,
    ready: false,
    status: params.status,
    lastEmoteAtMs: -Infinity,
    lastChatAtMs: -Infinity
  }
}

function syncAiSeatsForBetting(state: RoomInternalState): RoomInternalState {
  if (state.phase !== 'betting') return state
  if (!state.fillWithAi) {
    return state.aiSeats.length === 0 ? state : { ...state, aiSeats: [] }
  }
  const openSlots = Math.max(0, state.maxSeats - state.seats.length)
  const desiredCount = Math.min(2, openSlots)
  const nextAi = createIdleAiSeats(state.loungeId).slice(0, desiredCount)
  return { ...state, aiSeats: nextAi }
}

function migrateHost(state: RoomInternalState, nowMs: number, onlyIfMissing = false): RoomInternalState {
  const ordered = sortSeatsByIndex(state.seats)
  const currentHost = ordered.find((s) => s.seatId === state.hostSeatId)

  if (!currentHost) {
    const connected = ordered.find((s) => s.connected)
    const fallback = connected ?? ordered[0]
    return { ...state, hostSeatId: fallback ? fallback.seatId : '' }
  }

  if (onlyIfMissing) return state

  if (
    !currentHost.connected &&
    currentHost.disconnectedAtMs !== null &&
    nowMs >= currentHost.disconnectedAtMs + MP_TIMERS.hostGraceMs
  ) {
    const nextConnected = ordered.find((s) => s.connected)
    if (nextConnected && nextConnected.seatId !== state.hostSeatId) {
      return { ...state, hostSeatId: nextConnected.seatId }
    }
  }

  return state
}

function isSeatExpired(seat: RoomSeatInternal, nowMs: number): boolean {
  return (
    seat.pendingRemoval ||
    (!seat.connected && seat.disconnectDeadlineMs !== null && nowMs >= seat.disconnectDeadlineMs)
  )
}

function pruneExpiredBettingOrRoundOverSeats(
  state: RoomInternalState,
  nowMs: number
): RoomInternalState {
  if (state.phase !== 'betting' && state.phase !== 'round-over') return state
  const remaining = state.seats.filter((seat) => !isSeatExpired(seat, nowMs))
  if (remaining.length === state.seats.length) return state
  let next: RoomInternalState = { ...state, seats: remaining }
  next = migrateHost(next, nowMs, true)
  if (next.phase === 'betting') {
    next = syncAiSeatsForBetting(next)
  }
  return next
}

function resetToBettingPhase(state: RoomInternalState, nowMs: number): RoomInternalState {
  let working = cloneState(state)
  working.phase = 'betting'
  working = pruneExpiredBettingOrRoundOverSeats(working, nowMs)

  working.seats = sortSeatsByIndex(working.seats).map((seat) => ({
    ...seat,
    stagedBet: 0,
    stagedSideBets: emptySideBets(),
    sideBetResults: [],
    hands: [],
    insuranceBet: 0,
    insuranceOutcome: 'none',
    insuranceDecided: false,
    ready: false,
    status: 'active',
    netProfit: computeNetProfit(seat.bankroll, working.startingBankroll, seat.rebuys)
  }))

  working.dealerCards = []
  working.activeTurnSeatId = null
  working.activeHandIndex = 0
  working.aiTurnCursor = 0
  working.nextStepAtMs = null
  working.phaseDeadlineMs = null
  working.reshuffledThisRound = false
  working.lastActivityMs = nowMs
  working = syncAiSeatsForBetting(working)
  return migrateHost(working, nowMs, true)
}

function updateBettingDeadline(state: RoomInternalState, nowMs: number): RoomInternalState {
  const minBet = getLoungeDefinition(state.loungeId).minBet
  const hasValidBet = state.seats.some((s) => s.connected && s.stagedBet >= minBet)
  if (!hasValidBet) {
    return { ...state, phaseDeadlineMs: null }
  }
  return {
    ...state,
    phaseDeadlineMs: state.phaseDeadlineMs ?? nowMs + MP_TIMERS.bettingMs
  }
}

function drawCardFromRoomShoe(
  state: RoomInternalState,
  deckCount: 1 | 4 | 6 | 8,
  faceUp: boolean,
  rng: () => number,
  events: RoomEvent[]
): { state: RoomInternalState; card: Card } {
  const res = drawFromShoe(state.shoe, deckCount, faceUp, rng)
  if (res.reshuffled) {
    events.push(soundEvent('shuffle'))
  }
  return {
    state: {
      ...state,
      shoe: res.shoe,
      reshuffledThisRound: state.reshuffledThisRound || res.reshuffled
    },
    card: res.card
  }
}

function hasAnyNonBustNonBjHand(state: RoomInternalState): boolean {
  for (const seat of state.seats) {
    if (seat.status !== 'active') continue
    for (const hand of seat.hands) {
      const ev = evaluateHand(hand.cards, { isSplit: hand.isSplit })
      if (!ev.isBust && !ev.isBlackjack) return true
    }
  }
  for (const ai of state.aiSeats) {
    if (ai.cards.length === 0) continue
    const ev = evaluateHand(ai.cards, { countHidden: true })
    if (!ev.isBust && !ev.isBlackjack) return true
  }
  return false
}

function revealDealerCards(
  state: RoomInternalState,
  events: RoomEvent[]
): RoomInternalState {
  const hadHidden = state.dealerCards.some((card) => !card.faceUp)
  if (!hadHidden) return state
  events.push(soundEvent('flip'))
  return {
    ...state,
    dealerCards: state.dealerCards.map((card) => (card.faceUp ? card : { ...card, faceUp: true }))
  }
}

function settleHandAgainstDealer(
  hand: PlayerHand,
  dealerEval: ReturnType<typeof evaluateHand>
): { outcome: HandOutcome; payout: number } {
  const playerEval = evaluateHand(hand.cards, { isSplit: hand.isSplit })
  if (playerEval.isBust) {
    return { outcome: 'bust', payout: 0 }
  }
  if (playerEval.isBlackjack && dealerEval.isBlackjack) {
    return { outcome: 'push', payout: hand.bet }
  }
  if (playerEval.isBlackjack) {
    return { outcome: 'blackjack', payout: Math.floor(hand.bet * 2.5) }
  }
  if (dealerEval.isBlackjack) {
    return { outcome: 'lose', payout: 0 }
  }
  if (dealerEval.isBust || playerEval.total > dealerEval.total) {
    return { outcome: 'win', payout: hand.bet * 2 }
  }
  if (playerEval.total < dealerEval.total) {
    return { outcome: 'lose', payout: 0 }
  }
  return { outcome: 'push', payout: hand.bet }
}

function settleAllHands(
  state: RoomInternalState,
  nowMs: number,
  events: RoomEvent[]
): RoomInternalState {
  let working = revealDealerCards(state, events)
  const dealerEval = evaluateHand(working.dealerCards, { countHidden: true })

  working.seats = working.seats.map((seat) => {
    if (seat.status !== 'active' || seat.hands.length === 0) {
      return { ...seat, ready: false }
    }
    let bankroll = seat.bankroll
    const settledHands = seat.hands.map((hand) => {
      const { outcome, payout } = settleHandAgainstDealer(hand, dealerEval)
      bankroll += payout
      return {
        ...hand,
        isStood: true,
        outcome,
        payout
      }
    })
    return {
      ...seat,
      bankroll,
      netProfit: computeNetProfit(bankroll, working.startingBankroll, seat.rebuys),
      hands: settledHands,
      ready: false
    }
  })

  working.aiSeats = working.aiSeats.map((ai) => settleAiSeat(ai, working.dealerCards))

  // Deferred mid-hand disconnect removals apply cleanly once round settles
  const remaining = working.seats.filter((seat) => !seat.pendingRemoval)
  working = {
    ...working,
    seats: remaining,
    phase: 'round-over',
    activeTurnSeatId: null,
    activeHandIndex: 0,
    nextStepAtMs: null,
    phaseDeadlineMs: nowMs + MP_TIMERS.roundOverMs,
    lastActivityMs: nowMs
  }

  return migrateHost(working, nowMs, true)
}

function enterDealerTurnOrSettle(
  state: RoomInternalState,
  nowMs: number,
  events: RoomEvent[]
): RoomInternalState {
  if (!hasAnyNonBustNonBjHand(state)) {
    return settleAllHands(state, nowMs, events)
  }

  return {
    ...state,
    phase: 'dealer-turn',
    activeTurnSeatId: null,
    activeHandIndex: 0,
    phaseDeadlineMs: null,
    nextStepAtMs: nowMs + MP_DEALER_STEP_MS,
    lastActivityMs: nowMs
  }
}

function findNextPlayableAiIndex(aiSeats: AiSeatState[], startIndex: number): number {
  for (let i = startIndex; i < aiSeats.length; i++) {
    const ai = aiSeats[i]
    if (ai.cards.length === 0 || ai.isDoubled) continue
    const ev = evaluateHand(ai.cards, { countHidden: true })
    if (!ev.isBlackjack && !ev.isBust && ev.total < 21) {
      return i
    }
  }
  return -1
}

function finishHumanTurns(
  state: RoomInternalState,
  nowMs: number,
  events: RoomEvent[]
): RoomInternalState {
  let working = cloneState(state)
  working.aiSeats = working.aiSeats.map((ai) => {
    if (ai.cards.length === 0) return ai
    const ev = evaluateHand(ai.cards, { countHidden: true })
    if (ev.isBlackjack) {
      return { ...ai, isActive: false, lastActionKey: 'ai.action.blackjack' }
    }
    return { ...ai, isActive: false }
  })

  const firstAi = findNextPlayableAiIndex(working.aiSeats, 0)
  if (firstAi >= 0) {
    working.aiSeats = working.aiSeats.map((ai, idx) =>
      idx === firstAi ? { ...ai, isActive: true } : ai
    )
    return {
      ...working,
      phase: 'ai-turns',
      aiTurnCursor: firstAi,
      activeTurnSeatId: null,
      activeHandIndex: 0,
      phaseDeadlineMs: null,
      nextStepAtMs: nowMs + MP_AI_STEP_MS,
      lastActivityMs: nowMs
    }
  }

  return enterDealerTurnOrSettle(working, nowMs, events)
}

function advanceTurnFrom(
  state: RoomInternalState,
  minSeatIndex: number,
  startHandIndex: number,
  nowMs: number,
  events: RoomEvent[]
): RoomInternalState {
  const working = cloneState(state)
  const ordered = sortSeatsByIndex(working.seats)

  for (const seat of ordered) {
    if (seat.seatIndex < minSeatIndex || seat.status !== 'active') continue
    const firstHandIdx = seat.seatIndex === minSeatIndex ? startHandIndex : 0

    for (let hIdx = firstHandIdx; hIdx < seat.hands.length; hIdx++) {
      const hand = seat.hands[hIdx]
      const ev = evaluateHand(hand.cards, { isSplit: hand.isSplit })

      if (hand.isStood || ev.isBlackjack || ev.total >= 21) {
        hand.isStood = true
        continue
      }

      if (!seat.connected) {
        hand.isStood = true
        events.push(soundEvent('knock', seat.seatId))
        continue
      }

      return {
        ...working,
        phase: 'player-turns',
        activeTurnSeatId: seat.seatId,
        activeHandIndex: hIdx,
        phaseDeadlineMs: nowMs + MP_TIMERS.turnMs,
        nextStepAtMs: null,
        lastActivityMs: nowMs
      }
    }
  }

  return finishHumanTurns(working, nowMs, events)
}

function maybeResetRoundOverIfAllReady(
  state: RoomInternalState,
  nowMs: number
): RoomInternalState {
  if (state.phase !== 'round-over') return state
  const connectedSeats = state.seats.filter((s) => s.connected)
  if (connectedSeats.length > 0 && connectedSeats.every((s) => s.ready)) {
    return resetToBettingPhase(state, nowMs)
  }
  return state
}

function maybeResolveInsurance(
  state: RoomInternalState,
  nowMs: number,
  events: RoomEvent[]
): RoomInternalState {
  if (state.phase !== 'insurance') return state
  const allDecided = state.seats
    .filter((s) => s.status === 'active')
    .every((s) => s.insuranceDecided)
  return allDecided ? resolveInsurancePhase(state, nowMs, events) : state
}

function resolveInsurancePhase(
  state: RoomInternalState,
  nowMs: number,
  events: RoomEvent[]
): RoomInternalState {
  let working = cloneState(state)
  const dealerEval = evaluateHand(working.dealerCards, { countHidden: true })

  if (dealerEval.isBlackjack) {
    working.seats = working.seats.map((seat) => {
      if (seat.status !== 'active') return seat
      const insuranceReturn = seat.insuranceBet > 0 ? seat.insuranceBet * 3 : 0
      const bankroll = seat.bankroll + insuranceReturn
      return {
        ...seat,
        bankroll,
        netProfit: computeNetProfit(bankroll, working.startingBankroll, seat.rebuys),
        insuranceOutcome: seat.insuranceBet > 0 ? 'won' : 'none',
        insuranceDecided: true
      }
    })
    return settleAllHands(working, nowMs, events)
  }

  working.seats = working.seats.map((seat) => {
    if (seat.status !== 'active') return seat
    return {
      ...seat,
      insuranceOutcome: seat.insuranceBet > 0 ? 'lost' : 'none',
      insuranceDecided: true
    }
  })

  return advanceTurnFrom(working, 0, 0, nowMs, events)
}

function dealRound(
  state: RoomInternalState,
  nowMs: number,
  events: RoomEvent[],
  rng: () => number
): RoomInternalState {
  const lounge = getLoungeDefinition(state.loungeId)
  const deckCount = lounge.defaultDeckCount
  let working = cloneState(state)
  working.phase = 'dealing'
  working.phaseDeadlineMs = null
  working.nextStepAtMs = null
  working.reshuffledThisRound = false

  if (working.shoe.length <= getCutCardThreshold(deckCount)) {
    working.shoe = createShoe(deckCount, rng)
    working.reshuffledThisRound = true
    events.push(soundEvent('shuffle'))
  }

  // Validate connected active bettors vs spectators; refund/clear disconnected or sub-minBet staged wagers
  const activeSeatIds = new Set<string>()
  const wagersBySeat = new Map<string, { bet: number; sideBets: SideBetWagers }>()

  working.seats = sortSeatsByIndex(working.seats).map((seat) => {
    const sideBetTotal = sumSideBets(seat.stagedSideBets)
    const valid =
      seat.connected &&
      seat.stagedBet >= lounge.minBet &&
      seat.stagedBet <= lounge.maxBet &&
      seat.stagedBet + sideBetTotal <= seat.bankroll

    if (!valid) {
      return {
        ...seat,
        stagedBet: 0,
        stagedSideBets: emptySideBets(),
        sideBetResults: [],
        hands: [],
        insuranceBet: 0,
        insuranceOutcome: 'none',
        insuranceDecided: true,
        ready: false,
        status: 'spectating'
      }
    }

    activeSeatIds.add(seat.seatId)
    wagersBySeat.set(seat.seatId, {
      bet: seat.stagedBet,
      sideBets: { ...seat.stagedSideBets }
    })
    return {
      ...seat,
      sideBetResults: [],
      hands: [],
      insuranceBet: 0,
      insuranceOutcome: 'none',
      insuranceDecided: false,
      ready: false,
      status: 'active'
    }
  })

  const draw = (faceUp: boolean): Card => {
    const res = drawCardFromRoomShoe(working, deckCount, faceUp, rng, events)
    working = res.state
    events.push(soundEvent('card'))
    return res.card
  }

  const firstCards = new Map<string, Card>()
  const secondCards = new Map<string, Card>()

  // Authentic dealing order: 1st card to active human seats -> dealer upcard -> 2nd card -> dealer hole -> AI seats
  for (const seat of working.seats) {
    if (!activeSeatIds.has(seat.seatId)) continue
    firstCards.set(seat.seatId, draw(true))
  }

  const dealerUpcard = draw(true)

  for (const seat of working.seats) {
    if (!activeSeatIds.has(seat.seatId)) continue
    secondCards.set(seat.seatId, draw(true))
  }

  const dealerHoleCard = draw(false)
  working.dealerCards = [dealerUpcard, dealerHoleCard]

  if (working.fillWithAi && working.aiSeats.length > 0) {
    const nextAiSeats = working.aiSeats.map((ai) => {
      const c1 = draw(true)
      const c2 = draw(true)
      return {
        ...ai,
        cards: [c1, c2],
        isDoubled: false,
        isActive: false,
        outcome: 'pending' as const,
        lastActionKey: null
      }
    })
    working.aiSeats = nextAiSeats
  } else {
    working.aiSeats = []
  }

  // Create hands & settle side bets immediately
  working.seats = working.seats.map((seat) => {
    if (!activeSeatIds.has(seat.seatId)) return seat
    const wager = wagersBySeat.get(seat.seatId)!
    const c1 = firstCards.get(seat.seatId)!
    const c2 = secondCards.get(seat.seatId)!
    const sideBetTotal = sumSideBets(wager.sideBets)
    const sideBetResults = settleSideBets([c1, c2], dealerUpcard, wager.sideBets)
    const sideBetPayout = sideBetResults.reduce((sum, res) => sum + res.payout, 0)
    const bankroll = seat.bankroll - wager.bet - sideBetTotal + sideBetPayout

    const handEval = evaluateHand([c1, c2], { countHidden: true })
    if (handEval.isBlackjack) {
      events.push(soundEvent('blackjack', seat.seatId))
    }

    const hand: PlayerHand = {
      id: nextUid('hand'),
      cards: [c1, c2],
      bet: wager.bet,
      isDoubled: false,
      isSplit: false,
      isSplitAces: false,
      isStood: handEval.isBlackjack,
      outcome: 'pending',
      payout: 0
    }

    return {
      ...seat,
      bankroll,
      netProfit: computeNetProfit(bankroll, working.startingBankroll, seat.rebuys),
      stagedBet: 0,
      stagedSideBets: emptySideBets(),
      sideBetResults,
      hands: [hand]
    }
  })

  // Insurance check when dealer shows Ace
  if (dealerUpcard.rank === 'A') {
    let anyEligible = false
    working.seats = working.seats.map((seat) => {
      if (seat.status !== 'active' || seat.hands.length === 0) return seat
      const insuranceCost = Math.floor(seat.hands[0].bet / 2)
      const eligible = seat.connected && insuranceCost > 0 && seat.bankroll >= insuranceCost
      if (eligible) {
        anyEligible = true
        return { ...seat, insuranceDecided: false }
      }
      return { ...seat, insuranceDecided: true, insuranceBet: 0, insuranceOutcome: 'none' }
    })

    if (anyEligible) {
      return {
        ...working,
        phase: 'insurance',
        phaseDeadlineMs: nowMs + MP_TIMERS.insuranceMs,
        activeTurnSeatId: null,
        activeHandIndex: 0,
        lastActivityMs: nowMs
      }
    }

    return resolveInsurancePhase(working, nowMs, events)
  }

  // Dealer natural check under 10-value upcard
  const dealerEval = evaluateHand(working.dealerCards, { countHidden: true })
  if (dealerEval.isBlackjack) {
    return settleAllHands(working, nowMs, events)
  }

  return advanceTurnFrom(working, 0, 0, nowMs, events)
}

function maybeAdvanceBetting(
  state: RoomInternalState,
  nowMs: number,
  events: RoomEvent[],
  rng: () => number
): RoomInternalState {
  if (state.phase !== 'betting') return state
  const minBet = getLoungeDefinition(state.loungeId).minBet
  const connected = state.seats.filter((s) => s.connected)
  if (connected.length === 0) {
    return updateBettingDeadline(state, nowMs)
  }

  const allReady = connected.every((s) => s.ready)
  const hasValidBet = connected.some((s) => s.stagedBet >= minBet)
  if (allReady && hasValidBet) {
    return dealRound(state, nowMs, events, rng)
  }

  return updateBettingDeadline(state, nowMs)
}

function applyBetAmount(
  seat: RoomSeatInternal,
  lounge: ReturnType<typeof getLoungeDefinition>,
  action: StageBetAction
): { ok: true; nextBet: number } | { ok: false; code: MultiplayerErrorCode; message: string } {
  const availableForMain = Math.max(0, seat.bankroll - sumSideBets(seat.stagedSideBets))

  if (action.type === 'clear') {
    return { ok: true, nextBet: 0 }
  }

  if (action.type === 'add') {
    if (!Number.isInteger(action.amount) || action.amount <= 0) {
      return { ok: false, code: 'INVALID_PAYLOAD', message: 'Invalid chip amount' }
    }
    const nextBet = seat.stagedBet + action.amount
    if (nextBet > availableForMain) {
      return { ok: false, code: 'INSUFFICIENT_FUNDS', message: 'Insufficient bankroll' }
    }
    if (nextBet > lounge.maxBet) {
      return { ok: false, code: 'INVALID_ACTION', message: 'Exceeds table maximum bet' }
    }
    return { ok: true, nextBet }
  }

  if (!Number.isInteger(action.amount) || action.amount < 0) {
    return { ok: false, code: 'INVALID_PAYLOAD', message: 'Invalid bet amount' }
  }
  if (action.amount > availableForMain) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS', message: 'Insufficient bankroll' }
  }
  if (action.amount > lounge.maxBet) {
    return { ok: false, code: 'INVALID_ACTION', message: 'Exceeds table maximum bet' }
  }
  return { ok: true, nextBet: action.amount }
}

/** Create a brand-new authoritative multiplayer room initialized in the betting phase. */
export function createRoomState(params: CreateRoomParams): RoomInternalState {
  const rng = params.rng ?? Math.random
  const lounge = getLoungeDefinition(params.loungeId)
  const deckCount = lounge.defaultDeckCount
  const shoe = createShoe(deckCount, rng)
  const nickname = sanitizeNickname(params.hostNickname) ?? 'Host'

  const hostSeat = createSeatInternal({
    seatIndex: 0,
    nickname,
    startingBankroll: params.startingBankroll,
    status: 'active',
    rng
  })

  const base: RoomInternalState = {
    roomCode: params.roomCode,
    hostSeatId: hostSeat.seatId,
    loungeId: params.loungeId,
    startingBankroll: params.startingBankroll,
    maxSeats: params.maxSeats,
    fillWithAi: params.fillWithAi,
    phase: 'betting',
    phaseDeadlineMs: null,
    nextStepAtMs: null,
    aiTurnCursor: 0,
    shoe,
    shoeSize: deckCount * 52,
    reshuffledThisRound: false,
    activeTurnSeatId: null,
    activeHandIndex: 0,
    dealerCards: [],
    seats: [hostSeat],
    aiSeats: [],
    chat: [],
    lastActivityMs: params.nowMs
  }

  return syncAiSeatsForBetting(base)
}

/** Join an existing room as a new seat or reconnect an existing session via sessionToken. */
export function joinRoom(
  state: RoomInternalState,
  params: JoinRoomParams,
  rng: () => number = Math.random
): EngineResult<RoomInternalState, { seatId: string; sessionToken: string }> {
  const nickname = sanitizeNickname(params.nickname)
  if (!nickname) {
    return fail(state, 'INVALID_PAYLOAD', 'Invalid nickname')
  }

  if (params.sessionToken !== undefined) {
    const existing = state.seats.find((s) => s.sessionToken === params.sessionToken)
    if (!existing || isSeatExpired(existing, params.nowMs)) {
      return fail(state, 'SESSION_EXPIRED', 'Session expired')
    }

    let working = cloneState(state)
    working.seats = working.seats.map((seat) =>
      seat.seatId === existing.seatId
        ? {
            ...seat,
            connected: true,
            disconnectDeadlineMs: null,
            disconnectedAtMs: null,
            pendingRemoval: false
          }
        : seat
    )
    working.lastActivityMs = params.nowMs
    if (working.phase === 'betting') {
      working = updateBettingDeadline(working, params.nowMs)
    }
    return ok(working, [], { seatId: existing.seatId, sessionToken: existing.sessionToken })
  }

  let working = pruneExpiredBettingOrRoundOverSeats(cloneState(state), params.nowMs)
  if (working.seats.length >= working.maxSeats) {
    return fail(state, 'ROOM_FULL', 'Room is full')
  }

  const takenIndices = new Set(working.seats.map((s) => s.seatIndex))
  let seatIndex = 0
  while (takenIndices.has(seatIndex)) {
    seatIndex += 1
  }

  const newSeat = createSeatInternal({
    seatIndex,
    nickname,
    startingBankroll: working.startingBankroll,
    status: working.phase === 'betting' ? 'active' : 'spectating',
    rng
  })

  working.seats = sortSeatsByIndex([...working.seats, newSeat])
  working.lastActivityMs = params.nowMs
  if (working.phase === 'betting') {
    working = syncAiSeatsForBetting(working)
  }

  return ok(working, [], { seatId: newSeat.seatId, sessionToken: newSeat.sessionToken })
}

/** Remove a seat explicitly on leave_room, migrating host and advancing turns if needed. */
export function leaveRoom(
  state: RoomInternalState,
  seatId: string,
  nowMs: number,
  rng: () => number = Math.random
): EngineResult {
  const leavingSeat = state.seats.find((s) => s.seatId === seatId)
  if (!leavingSeat) {
    return fail(state, 'NOT_IN_ROOM', 'Seat not in room')
  }

  const events: RoomEvent[] = []
  let working = cloneState(state)
  const wasActiveTurn =
    working.phase === 'player-turns' && working.activeTurnSeatId === seatId

  working.seats = working.seats.filter((s) => s.seatId !== seatId)
  working.lastActivityMs = nowMs
  working = migrateHost(working, nowMs, true)

  if (working.seats.length === 0) {
    return ok(resetToBettingPhase(working, nowMs), events)
  }

  if (working.phase === 'betting') {
    working = syncAiSeatsForBetting(working)
    working = maybeAdvanceBetting(working, nowMs, events, rng)
    return ok(working, events)
  }

  if (working.phase === 'round-over') {
    return ok(maybeResetRoundOverIfAllReady(working, nowMs), events)
  }

  if (working.phase === 'insurance') {
    return ok(maybeResolveInsurance(working, nowMs, events), events)
  }

  if (wasActiveTurn) {
    working = advanceTurnFrom(working, leavingSeat.seatIndex + 1, 0, nowMs, events)
  }

  return ok(working, events)
}

/** Mark a seat disconnected with 30s grace, auto-standing immediately if currently on turn. */
export function handleDisconnect(
  state: RoomInternalState,
  seatId: string,
  nowMs: number,
  rng: () => number = Math.random
): EngineResult {
  const target = state.seats.find((s) => s.seatId === seatId)
  if (!target) {
    return fail(state, 'NOT_IN_ROOM', 'Seat not in room')
  }

  const events: RoomEvent[] = []
  let working = cloneState(state)

  working.seats = working.seats.map((seat) => {
    if (seat.seatId !== seatId) return seat
    return {
      ...seat,
      connected: false,
      disconnectedAtMs: nowMs,
      disconnectDeadlineMs: nowMs + MP_TIMERS.graceMs,
      ready: working.phase === 'betting' ? false : seat.ready
    }
  })
  working.lastActivityMs = nowMs

  if (working.phase === 'betting') {
    working = maybeAdvanceBetting(working, nowMs, events, rng)
    return ok(working, events)
  }

  if (working.phase === 'round-over') {
    return ok(maybeResetRoundOverIfAllReady(working, nowMs), events)
  }

  if (working.phase === 'insurance') {
    working.seats = working.seats.map((seat) =>
      seat.seatId === seatId && seat.status === 'active' && !seat.insuranceDecided
        ? { ...seat, insuranceDecided: true, insuranceBet: 0, insuranceOutcome: 'none' }
        : seat
    )
    return ok(maybeResolveInsurance(working, nowMs, events), events)
  }

  if (working.phase === 'player-turns' && working.activeTurnSeatId === seatId) {
    working.seats = working.seats.map((seat) => {
      if (seat.seatId !== seatId) return seat
      return {
        ...seat,
        hands: seat.hands.map((hand) => ({ ...hand, isStood: true }))
      }
    })
    events.push(soundEvent('knock', seatId))
    working = advanceTurnFrom(working, target.seatIndex + 1, 0, nowMs, events)
  }

  return ok(working, events)
}

/** Stage, add to, or clear a player's main wager during the betting phase. */
export function stageBetAction(
  state: RoomInternalState,
  seatId: string,
  action: StageBetAction,
  nowMs: number
): EngineResult {
  if (state.phase !== 'betting') {
    return fail(state, 'INVALID_ACTION', 'Bets can only be modified during betting phase')
  }

  const target = state.seats.find((s) => s.seatId === seatId)
  if (!target) {
    return fail(state, 'NOT_IN_ROOM', 'Seat not in room')
  }

  const lounge = getLoungeDefinition(state.loungeId)
  const validation = applyBetAmount(target, lounge, action)
  if (!validation.ok) {
    return fail(state, validation.code, validation.message)
  }

  let working = cloneState(state)
  working.seats = working.seats.map((seat) =>
    seat.seatId === seatId
      ? {
          ...seat,
          stagedBet: validation.nextBet,
          ready: false
        }
      : seat
  )
  working.lastActivityMs = nowMs
  working = updateBettingDeadline(working, nowMs)

  const events = validation.nextBet !== target.stagedBet ? [soundEvent('chip', seatId)] : []
  return ok(working, events)
}

/** Add to or clear a Perfect Pairs or 21+3 side bet during the betting phase. */
export function toggleSideBet(
  state: RoomInternalState,
  seatId: string,
  sideBet: SideBetType,
  action: 'add' | 'clear',
  nowMs: number,
  amount?: number
): EngineResult {
  if (state.phase !== 'betting') {
    return fail(state, 'INVALID_ACTION', 'Side bets can only be modified during betting phase')
  }

  const target = state.seats.find((s) => s.seatId === seatId)
  if (!target) {
    return fail(state, 'NOT_IN_ROOM', 'Seat not in room')
  }

  const lounge = getLoungeDefinition(state.loungeId)
  const working = cloneState(state)
  const events: RoomEvent[] = []

  if (action === 'clear') {
    const prev = target.stagedSideBets[sideBet]
    working.seats = working.seats.map((seat) =>
      seat.seatId === seatId
        ? {
            ...seat,
            stagedSideBets: { ...seat.stagedSideBets, [sideBet]: 0 },
            ready: false
          }
        : seat
    )
    working.lastActivityMs = nowMs
    if (prev > 0) events.push(soundEvent('chip', seatId))
    return ok(working, events)
  }

  const step = amount ?? lounge.chips[0]
  if (!Number.isInteger(step) || step <= 0) {
    return fail(state, 'INVALID_PAYLOAD', 'Invalid side bet amount')
  }

  const remainingForBet =
    target.bankroll - target.stagedBet - sumSideBets(target.stagedSideBets)
  if (remainingForBet < step) {
    return fail(state, 'INSUFFICIENT_FUNDS', 'Insufficient bankroll for side bet')
  }

  const nextValue = target.stagedSideBets[sideBet] + step
  if (nextValue > lounge.maxSideBet) {
    return fail(state, 'INVALID_ACTION', 'Exceeds table maximum side bet')
  }

  working.seats = working.seats.map((seat) =>
    seat.seatId === seatId
      ? {
          ...seat,
          stagedSideBets: { ...seat.stagedSideBets, [sideBet]: nextValue },
          ready: false
        }
      : seat
  )
  working.lastActivityMs = nowMs
  events.push(soundEvent('chip', seatId))
  return ok(working, events)
}

/** Toggle a seat's ready status during betting (starts deal if all ready) or round-over. */
export function setReady(
  state: RoomInternalState,
  seatId: string,
  ready: boolean,
  nowMs: number,
  rng: () => number = Math.random
): EngineResult {
  const target = state.seats.find((s) => s.seatId === seatId)
  if (!target) {
    return fail(state, 'NOT_IN_ROOM', 'Seat not in room')
  }

  if (state.phase === 'betting') {
    const lounge = getLoungeDefinition(state.loungeId)
    if (ready && target.stagedBet > 0 && target.stagedBet < lounge.minBet) {
      return fail(state, 'INVALID_ACTION', 'Staged bet is below lounge minimum')
    }
    if (ready && target.stagedBet + sumSideBets(target.stagedSideBets) > target.bankroll) {
      return fail(state, 'INSUFFICIENT_FUNDS', 'Insufficient bankroll')
    }

    const events: RoomEvent[] = []
    let working = cloneState(state)
    working.seats = working.seats.map((seat) =>
      seat.seatId === seatId ? { ...seat, ready } : seat
    )
    working.lastActivityMs = nowMs
    working = maybeAdvanceBetting(working, nowMs, events, rng)
    return ok(working, events)
  }

  if (state.phase === 'round-over') {
    let working = cloneState(state)
    working.seats = working.seats.map((seat) =>
      seat.seatId === seatId ? { ...seat, ready } : seat
    )
    working.lastActivityMs = nowMs
    working = maybeResetRoundOverIfAllReady(working, nowMs)
    return ok(working, [])
  }

  return fail(state, 'INVALID_ACTION', 'Ready toggle is only valid during betting or round-over')
}

/** Add a starting-bankroll rebuy during betting or round-over when below table minBet. */
export function applyRebuy(
  state: RoomInternalState,
  seatId: string,
  nowMs: number
): EngineResult {
  if (state.phase !== 'betting' && state.phase !== 'round-over') {
    return fail(state, 'INVALID_ACTION', 'Rebuy is only available between rounds')
  }

  const target = state.seats.find((s) => s.seatId === seatId)
  if (!target) {
    return fail(state, 'NOT_IN_ROOM', 'Seat not in room')
  }

  const minBet = getLoungeDefinition(state.loungeId).minBet
  if (target.bankroll >= minBet) {
    return fail(state, 'INVALID_ACTION', 'Bankroll is already above table minimum')
  }

  const working = cloneState(state)
  working.seats = working.seats.map((seat) => {
    if (seat.seatId !== seatId) return seat
    const bankroll = seat.bankroll + working.startingBankroll
    const rebuys = seat.rebuys + 1
    return {
      ...seat,
      bankroll,
      rebuys,
      netProfit: computeNetProfit(bankroll, working.startingBankroll, rebuys)
    }
  })
  working.lastActivityMs = nowMs
  return ok(working, [soundEvent('chip', seatId)])
}

/** Record an eligible active seat's insurance choice and resolve once all seats decide. */
export function submitInsuranceDecision(
  state: RoomInternalState,
  seatId: string,
  take: boolean,
  nowMs: number
): EngineResult {
  if (state.phase !== 'insurance') {
    return fail(state, 'INVALID_ACTION', 'Not currently in insurance phase')
  }

  const target = state.seats.find((s) => s.seatId === seatId)
  if (!target) {
    return fail(state, 'NOT_IN_ROOM', 'Seat not in room')
  }
  if (target.status !== 'active' || target.hands.length === 0 || target.insuranceDecided) {
    return fail(state, 'INVALID_ACTION', 'Seat is not awaiting an insurance decision')
  }

  const insuranceCost = Math.floor(target.hands[0].bet / 2)
  if (take && (insuranceCost <= 0 || target.bankroll < insuranceCost)) {
    return fail(state, 'INSUFFICIENT_FUNDS', 'Insufficient bankroll for insurance')
  }

  const events: RoomEvent[] = []
  let working = cloneState(state)
  working.seats = working.seats.map((seat) => {
    if (seat.seatId !== seatId) return seat
    const bet = take ? insuranceCost : 0
    const bankroll = seat.bankroll - bet
    if (take) {
      events.push(soundEvent('chip', seatId))
    }
    return {
      ...seat,
      bankroll,
      netProfit: computeNetProfit(bankroll, working.startingBankroll, seat.rebuys),
      insuranceBet: bet,
      insuranceDecided: true
    }
  })
  working.lastActivityMs = nowMs
  working = maybeResolveInsurance(working, nowMs, events)
  return ok(working, events)
}

/** Apply hit, stand, double, or split (capped at 2 hands) for the active seat and hand. */
export function applyPlayerAction(
  state: RoomInternalState,
  seatId: string,
  action: MpPlayerAction,
  nowMs: number,
  rng: () => number = Math.random
): EngineResult {
  if (state.phase !== 'player-turns') {
    return fail(state, 'INVALID_ACTION', 'Not currently in player-turns phase')
  }

  const target = state.seats.find((s) => s.seatId === seatId)
  if (!target) {
    return fail(state, 'NOT_IN_ROOM', 'Seat not in room')
  }
  if (state.activeTurnSeatId !== seatId) {
    return fail(state, 'NOT_YOUR_TURN', 'Not your turn')
  }

  const activeHand = target.hands[state.activeHandIndex]
  if (!activeHand || activeHand.isStood) {
    return fail(state, 'INVALID_ACTION', 'No active hand to act on')
  }

  const deckCount = getLoungeDefinition(state.loungeId).defaultDeckCount
  const handEval = evaluateHand(activeHand.cards, { isSplit: activeHand.isSplit })
  const events: RoomEvent[] = []
  let working = cloneState(state)
  working.lastActivityMs = nowMs

  if (action === 'stand') {
    working.seats = working.seats.map((seat) => {
      if (seat.seatId !== seatId) return seat
      return {
        ...seat,
        hands: seat.hands.map((h, idx) =>
          idx === working.activeHandIndex ? { ...h, isStood: true } : h
        )
      }
    })
    events.push(soundEvent('knock', seatId))
    working = advanceTurnFrom(working, target.seatIndex, working.activeHandIndex + 1, nowMs, events)
    return ok(working, events)
  }

  if (action === 'hit') {
    if (activeHand.isSplitAces || handEval.total >= 21) {
      return fail(state, 'INVALID_ACTION', 'Cannot hit this hand')
    }

    const drawn = drawCardFromRoomShoe(working, deckCount, true, rng, events)
    working = drawn.state
    events.push(soundEvent('card', seatId))

    let finishedHand = false
    working.seats = working.seats.map((seat) => {
      if (seat.seatId !== seatId) return seat
      return {
        ...seat,
        hands: seat.hands.map((h, idx) => {
          if (idx !== working.activeHandIndex) return h
          const nextCards = [...h.cards, drawn.card]
          const nextEval = evaluateHand(nextCards, { isSplit: h.isSplit })
          finishedHand = nextEval.total >= 21
          return {
            ...h,
            cards: nextCards,
            isStood: finishedHand,
            outcome: nextEval.isBust ? ('bust' as HandOutcome) : h.outcome
          }
        })
      }
    })

    if (finishedHand) {
      working = advanceTurnFrom(
        working,
        target.seatIndex,
        working.activeHandIndex + 1,
        nowMs,
        events
      )
    } else {
      working.phaseDeadlineMs = nowMs + MP_TIMERS.turnMs
    }
    return ok(working, events)
  }

  if (action === 'double') {
    if (activeHand.isSplitAces || activeHand.cards.length !== 2 || handEval.total >= 21) {
      return fail(state, 'INVALID_ACTION', 'Cannot double this hand')
    }
    if (target.bankroll < activeHand.bet) {
      return fail(state, 'INSUFFICIENT_FUNDS', 'Insufficient bankroll to double')
    }

    const drawn = drawCardFromRoomShoe(working, deckCount, true, rng, events)
    working = drawn.state
    events.push(soundEvent('chip', seatId), soundEvent('card', seatId))

    working.seats = working.seats.map((seat) => {
      if (seat.seatId !== seatId) return seat
      const bankroll = seat.bankroll - activeHand.bet
      return {
        ...seat,
        bankroll,
        netProfit: computeNetProfit(bankroll, working.startingBankroll, seat.rebuys),
        hands: seat.hands.map((h, idx) => {
          if (idx !== working.activeHandIndex) return h
          const nextCards = [...h.cards, drawn.card]
          const nextEval = evaluateHand(nextCards, { isSplit: h.isSplit })
          return {
            ...h,
            cards: nextCards,
            bet: h.bet * 2,
            isDoubled: true,
            isStood: true,
            outcome: nextEval.isBust ? ('bust' as HandOutcome) : h.outcome
          }
        })
      }
    })

    working = advanceTurnFrom(working, target.seatIndex, working.activeHandIndex + 1, nowMs, events)
    return ok(working, events)
  }

  // action === 'split'
  if (target.hands.length >= MAX_MP_SPLIT_HANDS) {
    return fail(state, 'INVALID_ACTION', `Maximum ${MAX_MP_SPLIT_HANDS} split hands allowed`)
  }
  if (!evaluateHand(activeHand.cards).canSplit) {
    return fail(state, 'INVALID_ACTION', 'Hand cannot be split')
  }
  if (target.bankroll < activeHand.bet) {
    return fail(state, 'INSUFFICIENT_FUNDS', 'Insufficient bankroll to split')
  }

  const firstDraw = drawCardFromRoomShoe(working, deckCount, true, rng, events)
  working = firstDraw.state
  const secondDraw = drawCardFromRoomShoe(working, deckCount, true, rng, events)
  working = secondDraw.state
  events.push(soundEvent('chip', seatId), soundEvent('card', seatId), soundEvent('card', seatId))

  const [firstCard, secondCard] = activeHand.cards
  const splittingAces = firstCard.rank === 'A' && secondCard.rank === 'A'
  const firstCards = [firstCard, firstDraw.card]
  const secondCards = [secondCard, secondDraw.card]
  const firstEval = evaluateHand(firstCards, { isSplit: true })
  const secondEval = evaluateHand(secondCards, { isSplit: true })

  const handA: PlayerHand = {
    id: activeHand.id,
    cards: firstCards,
    bet: activeHand.bet,
    isDoubled: false,
    isSplit: true,
    isSplitAces: splittingAces,
    isStood: splittingAces || firstEval.total === 21,
    outcome: 'pending',
    payout: 0
  }

  const handB: PlayerHand = {
    id: nextUid('hand'),
    cards: secondCards,
    bet: activeHand.bet,
    isDoubled: false,
    isSplit: true,
    isSplitAces: splittingAces,
    isStood: splittingAces || secondEval.total === 21,
    outcome: 'pending',
    payout: 0
  }

  working.seats = working.seats.map((seat) => {
    if (seat.seatId !== seatId) return seat
    const bankroll = seat.bankroll - activeHand.bet
    return {
      ...seat,
      bankroll,
      netProfit: computeNetProfit(bankroll, working.startingBankroll, seat.rebuys),
      hands: [handA, handB]
    }
  })

  if (handA.isStood) {
    working = advanceTurnFrom(working, target.seatIndex, 1, nowMs, events)
  } else {
    working.phaseDeadlineMs = nowMs + MP_TIMERS.turnMs
  }
  return ok(working, events)
}

function advanceAiCursorOrDealer(
  state: RoomInternalState,
  startFromIdx: number,
  nowMs: number,
  events: RoomEvent[]
): RoomInternalState {
  const nextIdx = findNextPlayableAiIndex(state.aiSeats, startFromIdx)
  if (nextIdx >= 0) {
    const updatedAi = state.aiSeats.map((ai, idx) =>
      idx === nextIdx ? { ...ai, isActive: true } : { ...ai, isActive: false }
    )
    return {
      ...state,
      aiSeats: updatedAi,
      aiTurnCursor: nextIdx,
      nextStepAtMs: nowMs + MP_AI_STEP_MS
    }
  }
  return enterDealerTurnOrSettle(
    {
      ...state,
      aiSeats: state.aiSeats.map((ai) => ({ ...ai, isActive: false }))
    },
    nowMs,
    events
  )
}

function stepAiTurn(
  state: RoomInternalState,
  nowMs: number,
  rng: () => number,
  events: RoomEvent[]
): RoomInternalState {
  const lounge = getLoungeDefinition(state.loungeId)
  let working = cloneState(state)
  const cursor = working.aiTurnCursor
  const ai = working.aiSeats[cursor]

  if (!ai || ai.cards.length === 0 || ai.isDoubled) {
    return advanceAiCursorOrDealer(working, cursor + 1, nowMs, events)
  }

  const curEval = evaluateHand(ai.cards, { countHidden: true })
  if (curEval.isBust || curEval.total >= 21) {
    return advanceAiCursorOrDealer(working, cursor + 1, nowMs, events)
  }

  const dealerUpcard = working.dealerCards.find((c) => c.faceUp) ?? working.dealerCards[0]
  if (!dealerUpcard) {
    return enterDealerTurnOrSettle(working, nowMs, events)
  }

  const action = decideAiAction(
    ai.cards,
    dealerUpcard,
    ai.profile.style,
    ai.cards.length === 2,
    lounge.defaultDealerHitsSoft17,
    lounge.defaultDeckCount
  )

  if (action === 'stand') {
    working.aiSeats = working.aiSeats.map((seat, idx) =>
      idx === cursor ? { ...seat, isActive: false, lastActionKey: 'ai.action.stand' } : seat
    )
    return advanceAiCursorOrDealer(working, cursor + 1, nowMs, events)
  }

  const drawn = drawCardFromRoomShoe(working, lounge.defaultDeckCount, true, rng, events)
  working = drawn.state
  events.push(soundEvent('card'))

  const nextCards = [...ai.cards, drawn.card]
  const nextEval = evaluateHand(nextCards, { countHidden: true })

  if (action === 'double') {
    working.aiSeats = working.aiSeats.map((seat, idx) =>
      idx === cursor
        ? {
            ...seat,
            bet: seat.bet * 2,
            isDoubled: true,
            isActive: false,
            cards: nextCards,
            lastActionKey: nextEval.isBust ? 'ai.action.bust' : 'ai.action.double'
          }
        : seat
    )
    return advanceAiCursorOrDealer(working, cursor + 1, nowMs, events)
  }

  const aiDone = nextEval.isBust || nextEval.total >= 21
  working.aiSeats = working.aiSeats.map((seat, idx) =>
    idx === cursor
      ? {
          ...seat,
          isActive: !aiDone,
          cards: nextCards,
          lastActionKey: nextEval.isBust ? 'ai.action.bust' : 'ai.action.hit'
        }
      : seat
  )

  if (aiDone) {
    return advanceAiCursorOrDealer(working, cursor + 1, nowMs, events)
  }

  return {
    ...working,
    nextStepAtMs: nowMs + MP_AI_STEP_MS,
    lastActivityMs: nowMs
  }
}

function shouldDealerHitNow(state: RoomInternalState): boolean {
  if (!hasAnyNonBustNonBjHand(state)) return false
  const dealerHitsSoft17 = getLoungeDefinition(state.loungeId).defaultDealerHitsSoft17
  const dealerEval = evaluateHand(state.dealerCards, { countHidden: true })
  if (dealerEval.total < 17) return true
  if (dealerHitsSoft17 && dealerEval.total === 17 && dealerEval.isSoft) return true
  return false
}

function stepDealerTurn(
  state: RoomInternalState,
  nowMs: number,
  rng: () => number,
  events: RoomEvent[]
): RoomInternalState {
  const deckCount = getLoungeDefinition(state.loungeId).defaultDeckCount
  let working = cloneState(state)

  if (working.dealerCards.some((card) => !card.faceUp)) {
    working = revealDealerCards(working, events)
    if (!shouldDealerHitNow(working)) {
      return settleAllHands(working, nowMs, events)
    }
    return {
      ...working,
      nextStepAtMs: nowMs + MP_DEALER_STEP_MS,
      lastActivityMs: nowMs
    }
  }

  if (shouldDealerHitNow(working)) {
    const drawn = drawCardFromRoomShoe(working, deckCount, true, rng, events)
    working = drawn.state
    working.dealerCards = [...working.dealerCards, drawn.card]
    events.push(soundEvent('card'))

    if (shouldDealerHitNow(working)) {
      return {
        ...working,
        nextStepAtMs: nowMs + MP_DEALER_STEP_MS,
        lastActivityMs: nowMs
      }
    }
  }

  return settleAllHands(working, nowMs, events)
}

/** Execute one timed AI or dealer progression step when in ai-turns or dealer-turn. */
export function stepAiOrDealer(
  state: RoomInternalState,
  nowMs: number,
  rng: () => number = Math.random
): EngineResult {
  if (state.phase !== 'ai-turns' && state.phase !== 'dealer-turn') {
    return fail(state, 'INVALID_ACTION', 'Not in AI or dealer turn phase')
  }

  const events: RoomEvent[] = []
  const next =
    state.phase === 'ai-turns'
      ? stepAiTurn(state, nowMs, rng, events)
      : stepDealerTurn(state, nowMs, rng, events)
  next.lastActivityMs = nowMs
  return ok(next, events)
}

/** Advance disconnect expirations, host migration, phase deadlines, and AI/dealer step timers. */
export function tickRoomTimers(
  state: RoomInternalState,
  nowMs: number,
  rng: () => number = Math.random
): EngineResult {
  const events: RoomEvent[] = []
  let working = cloneState(state)

  // 1. Check 30s disconnect grace expirations
  if (working.phase === 'betting' || working.phase === 'round-over') {
    const prevCount = working.seats.length
    working = pruneExpiredBettingOrRoundOverSeats(working, nowMs)
    if (working.phase === 'betting' && working.seats.length !== prevCount) {
      working = maybeAdvanceBetting(working, nowMs, events, rng)
    }
  } else {
    working.seats = working.seats.map((seat) =>
      !seat.connected && seat.disconnectDeadlineMs !== null && nowMs >= seat.disconnectDeadlineMs
        ? { ...seat, pendingRemoval: true }
        : seat
    )
  }

  // 2. Host disconnect migration after 15s hostGraceMs
  working = migrateHost(working, nowMs, false)

  // 3. Phase timers & step progressions
  if (working.phase === 'betting') {
    if (working.phaseDeadlineMs !== null && nowMs >= working.phaseDeadlineMs) {
      const minBet = getLoungeDefinition(working.loungeId).minBet
      // Refund/clear any sub-minBet staged wagers first
      working.seats = working.seats.map((seat) =>
        seat.stagedBet > 0 && seat.stagedBet < minBet
          ? { ...seat, stagedBet: 0, stagedSideBets: emptySideBets(), ready: false }
          : seat
      )
      const hasValidBet = working.seats.some((s) => s.connected && s.stagedBet >= minBet)
      if (hasValidBet) {
        working = dealRound(working, nowMs, events, rng)
      } else {
        working.phaseDeadlineMs = null
      }
    }
    return ok(working, events)
  }

  if (working.phase === 'insurance') {
    if (working.phaseDeadlineMs !== null && nowMs >= working.phaseDeadlineMs) {
      working.seats = working.seats.map((seat) =>
        seat.status === 'active' && !seat.insuranceDecided
          ? { ...seat, insuranceDecided: true, insuranceBet: 0 }
          : seat
      )
      working = resolveInsurancePhase(working, nowMs, events)
    }
    return ok(working, events)
  }

  if (working.phase === 'player-turns') {
    if (working.phaseDeadlineMs !== null && nowMs >= working.phaseDeadlineMs) {
      const activeId = working.activeTurnSeatId
      const activeSeat = working.seats.find((s) => s.seatId === activeId)
      if (activeSeat) {
        working.seats = working.seats.map((seat) => {
          if (seat.seatId !== activeId) return seat
          return {
            ...seat,
            hands: seat.hands.map((h, idx) =>
              idx === working.activeHandIndex ? { ...h, isStood: true } : h
            )
          }
        })
        events.push(soundEvent('knock', activeSeat.seatId))
        working = advanceTurnFrom(
          working,
          activeSeat.seatIndex,
          working.activeHandIndex + 1,
          nowMs,
          events
        )
      } else {
        working = advanceTurnFrom(working, 0, 0, nowMs, events)
      }
    }
  }

  if (working.phase === 'round-over') {
    if (working.phaseDeadlineMs !== null && nowMs >= working.phaseDeadlineMs) {
      working = resetToBettingPhase(working, nowMs)
    }
    return ok(working, events)
  }

  let steps = 0
  while (
    (working.phase === 'ai-turns' || working.phase === 'dealer-turn') &&
    working.nextStepAtMs !== null &&
    nowMs >= working.nextStepAtMs &&
    steps < MAX_STEP_ITERATIONS
  ) {
    const stepTime = working.nextStepAtMs
    const stepRes = stepAiOrDealer(working, stepTime, rng)
    if (!stepRes.ok) break
    working = stepRes.state
    events.push(...stepRes.events)
    steps += 1
  }

  return ok(working, events)
}

/** Emit a rate-limited table emote event for a seated player. */
export function appendEmote(
  state: RoomInternalState,
  seatId: string,
  emote: EmoteId,
  nowMs: number
): EngineResult {
  const target = state.seats.find((s) => s.seatId === seatId)
  if (!target) {
    return fail(state, 'NOT_IN_ROOM', 'Seat not in room')
  }
  if (!(EMOTE_IDS as readonly string[]).includes(emote)) {
    return fail(state, 'INVALID_PAYLOAD', 'Invalid emote')
  }
  if (nowMs - target.lastEmoteAtMs < EMOTE_COOLDOWN_MS) {
    return fail(state, 'RATE_LIMITED', 'Emote cooldown active')
  }

  const working = cloneState(state)
  working.seats = working.seats.map((seat) =>
    seat.seatId === seatId ? { ...seat, lastEmoteAtMs: nowMs } : seat
  )
  working.lastActivityMs = nowMs
  return ok(working, [emoteEvent(emote, seatId)])
}

/** Append a sanitized, rate-limited chat message capped to MAX_CHAT_HISTORY entries. */
export function appendChat(
  state: RoomInternalState,
  seatId: string,
  text: string,
  nowMs: number
): EngineResult {
  const target = state.seats.find((s) => s.seatId === seatId)
  if (!target) {
    return fail(state, 'NOT_IN_ROOM', 'Seat not in room')
  }

  const cleaned = typeof text === 'string' ? text.replace(/[\u0000-\u001F\u007F]/g, ' ').trim() : ''
  if (!cleaned || cleaned.length > MAX_CHAT_LENGTH) {
    return fail(state, 'INVALID_PAYLOAD', 'Chat text must be 1..140 characters')
  }
  if (nowMs - target.lastChatAtMs < CHAT_COOLDOWN_MS) {
    return fail(state, 'RATE_LIMITED', 'Chat cooldown active')
  }

  const message: ChatMessage = {
    id: nextUid('chat'),
    seatId,
    nickname: target.nickname,
    text: cleaned,
    timestamp: nowMs
  }

  const working = cloneState(state)
  working.seats = working.seats.map((seat) =>
    seat.seatId === seatId ? { ...seat, lastChatAtMs: nowMs } : seat
  )
  working.chat = [...working.chat, message].slice(-MAX_CHAT_HISTORY)
  working.lastActivityMs = nowMs
  return ok(working, [])
}

function toPublicCard(card: Card): PublicCard {
  return card.faceUp
    ? { id: card.id, faceUp: true, rank: card.rank, suit: card.suit }
    : { id: card.id, faceUp: false }
}

function toPublicHand(hand: PlayerHand): PublicPlayerHand {
  return {
    id: hand.id,
    cards: hand.cards.map((card) => ({
      id: card.id,
      faceUp: card.faceUp,
      rank: card.rank,
      suit: card.suit
    })),
    bet: hand.bet,
    isSplit: hand.isSplit,
    isDoubled: hand.isDoubled,
    isStood: hand.isStood,
    isSplitAces: hand.isSplitAces,
    outcome: hand.outcome,
    payout: hand.payout
  }
}

function toPublicSeat(seat: RoomSeatInternal): PublicPlayerSeat {
  return {
    seatId: seat.seatId,
    seatIndex: seat.seatIndex,
    nickname: seat.nickname,
    connected: seat.connected,
    bankroll: seat.bankroll,
    rebuys: seat.rebuys,
    netProfit: seat.netProfit,
    stagedBet: seat.stagedBet,
    stagedSideBets: { ...seat.stagedSideBets },
    sideBetResults: seat.sideBetResults.map((res) => ({ ...res })),
    hands: seat.hands.map(toPublicHand),
    insuranceBet: seat.insuranceBet,
    insuranceOutcome: seat.insuranceOutcome,
    insuranceDecided: seat.insuranceDecided,
    ready: seat.ready,
    status: seat.status
  }
}

/** Build a sanitized PublicRoomSnapshot with shoe omitted and hidden hole cards masked. */
export function buildPublicSnapshot(state: RoomInternalState, nowMs: number): PublicRoomSnapshot {
  const orderedSeats = sortSeatsByIndex(state.seats)
  const scoreboard: ScoreboardEntry[] = [...orderedSeats]
    .sort((a, b) => b.netProfit - a.netProfit || a.seatIndex - b.seatIndex)
    .map((seat) => ({
      seatId: seat.seatId,
      nickname: seat.nickname,
      bankroll: seat.bankroll,
      rebuys: seat.rebuys,
      netProfit: seat.netProfit,
      connected: seat.connected
    }))

  return {
    roomCode: state.roomCode,
    hostSeatId: state.hostSeatId,
    loungeId: state.loungeId,
    startingBankroll: state.startingBankroll,
    maxSeats: state.maxSeats,
    fillWithAi: state.fillWithAi,
    phase: state.phase,
    phaseDeadlineMs: state.phaseDeadlineMs,
    serverNowMs: nowMs,
    shoeRemaining: state.shoe.length,
    shoeSize: state.shoeSize,
    reshuffledThisRound: state.reshuffledThisRound,
    activeTurnSeatId: state.activeTurnSeatId,
    activeHandIndex: state.activeHandIndex,
    dealerCards: state.dealerCards.map(toPublicCard),
    seats: orderedSeats.map(toPublicSeat),
    aiSeats: state.aiSeats.map(cloneAiSeat),
    chat: state.chat.map((msg) => ({ ...msg })),
    scoreboard
  }
}
