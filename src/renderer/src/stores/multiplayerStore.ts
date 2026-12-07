import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { soundManager } from '@renderer/audio/sound'
import {
  MultiplayerClient,
  type MultiplayerClientCloseInfo
} from '@renderer/net/multiplayerClient'
import { evaluateHand } from '@shared/engine/hand'
import { getLoungeDefinition } from '@shared/engine/lounges'
import { t, type Locale, type TranslationKey } from '@shared/i18n'
import {
  EMOTE_IDS,
  MAX_CHAT_LENGTH,
  isValidWsUrl,
  normalizeRoomCode,
  sanitizeNickname,
  type ChatMessage,
  type ClientMessage,
  type EmoteId,
  type MpRoomPhase,
  type MultiplayerErrorCode,
  type PublicCard,
  type PublicPlayerHand,
  type PublicPlayerSeat,
  type PublicRoomSnapshot,
  type RoomEvent,
  type RoomSoundKind,
  type ServerMessage
} from '@shared/multiplayer/protocol'
import type { Card, GameSettings, LoungeId, SideBetType } from '@shared/types'
import { useGameStore } from './gameStore'

const DEFAULT_MULTIPLAYER_SERVER_URL = 'ws://localhost:3121'
const EMOTE_BUBBLE_TTL_MS = 2400
const COUNTDOWN_TICK_MS = 500
const MAX_MP_SPLIT_HANDS = 2

export interface CreateRoomOptions {
  nickname?: string
  loungeId: LoungeId
  startingBankroll: number
  maxSeats: number
  fillWithAi: boolean
  serverUrl?: string
}

export interface JoinRoomOptions {
  roomCode: string
  nickname?: string
  serverUrl?: string
  sessionToken?: string
}

const MP_ERROR_KEYS: Record<MultiplayerErrorCode, TranslationKey> = {
  ROOM_NOT_FOUND: 'mp.err.ROOM_NOT_FOUND',
  ROOM_FULL: 'mp.err.ROOM_FULL',
  INVALID_PAYLOAD: 'mp.err.INVALID_PAYLOAD',
  PAYLOAD_TOO_LARGE: 'mp.err.PAYLOAD_TOO_LARGE',
  NOT_IN_ROOM: 'mp.err.NOT_IN_ROOM',
  NOT_YOUR_TURN: 'mp.err.NOT_YOUR_TURN',
  INVALID_ACTION: 'mp.err.INVALID_ACTION',
  INSUFFICIENT_FUNDS: 'mp.err.INSUFFICIENT_FUNDS',
  RATE_LIMITED: 'mp.err.RATE_LIMITED',
  SERVER_FULL: 'mp.err.SERVER_FULL',
  SESSION_EXPIRED: 'mp.err.SESSION_EXPIRED'
}

type MpClientErrorCode = MultiplayerErrorCode | 'CONNECTION_FAILED' | 'GENERIC'

function translateMpError(locale: Locale, code: MpClientErrorCode): string {
  if (code === 'CONNECTION_FAILED') return t(locale, 'mp.err.CONNECTION_FAILED')
  if (code === 'GENERIC') return t(locale, 'mp.err.GENERIC')
  const key = MP_ERROR_KEYS[code] ?? 'mp.err.GENERIC'
  return t(locale, key)
}

function sumSeatSideBets(seat: PublicPlayerSeat): number {
  return (
    Math.max(0, seat.stagedSideBets.perfectPairs) +
    Math.max(0, seat.stagedSideBets.twentyOnePlusThree)
  )
}

function hasValidSeatWager(seat: PublicPlayerSeat, minBet: number, maxBet: number): boolean {
  const sideBets = sumSeatSideBets(seat)
  return (
    seat.stagedBet >= minBet &&
    seat.stagedBet <= maxBet &&
    seat.stagedBet + sideBets <= seat.bankroll
  )
}

function resolveDefaultServerUrl(configured?: string): string {
  const trimmed = configured?.trim()
  if (trimmed) return trimmed
  const rawEnvUrl = import.meta.env?.VITE_MULTIPLAYER_SERVER_URL
  const envUrl = typeof rawEnvUrl === 'string' ? rawEnvUrl.trim() : ''
  return envUrl || DEFAULT_MULTIPLAYER_SERVER_URL
}

function toEvaluatableCards(cards: PublicCard[]): Card[] {
  return cards.filter((c): c is Card => c.rank !== undefined && c.suit !== undefined)
}

function playRoomSound(sound: RoomSoundKind): void {
  switch (sound) {
    case 'card':
      soundManager.playCard()
      break
    case 'chip':
      soundManager.playChip()
      break
    case 'knock':
      soundManager.playTableKnock()
      break
    case 'flip':
      soundManager.playFlip()
      break
    case 'shuffle':
      soundManager.playShuffle()
      break
    case 'blackjack':
      soundManager.playBlackjack()
      break
  }
}

export const useMultiplayerStore = defineStore('multiplayer', () => {
  const gameStore = useGameStore()

  const snapshot = ref<PublicRoomSnapshot | null>(null)
  const localSeatId = ref<string | null>(null)
  const sessionToken = ref<string | null>(null)
  const connecting = ref(false)
  const reconnecting = ref(false)
  const errorMessage = ref<string | null>(null)
  const activeEmotesBySeat = ref<Record<string, EmoteId>>({})
  const unreadChatCount = ref(0)
  const chatOpen = ref(false)
  const pingMs = ref<number | null>(null)
  const lastBetAmount = ref(0)

  const activeServerUrl = ref<string | null>(null)
  const clockOffsetMs = ref(0)
  const nowMs = ref(Date.now())

  const seenChatIds = new Set<string>()
  const emoteTimers = new Map<string, ReturnType<typeof setTimeout>>()
  let countdownTimer: ReturnType<typeof setInterval> | null = null
  let pendingHandshake: ClientMessage | null = null
  let pendingSessionNickname: string | null = null
  let pendingRoundBet = 0
  let roundBetCaptured = false

  const inRoom = computed(() => Boolean(snapshot.value && localSeatId.value))

  const localSeat = computed<PublicPlayerSeat | null>(
    () => snapshot.value?.seats.find((s) => s.seatId === localSeatId.value) ?? null
  )

  const otherSeats = computed<PublicPlayerSeat[]>(() =>
    (snapshot.value?.seats ?? []).filter((s) => s.seatId !== localSeatId.value)
  )

  const activeLounge = computed(() =>
    getLoungeDefinition(snapshot.value?.loungeId ?? gameStore.settings.loungeId)
  )

  const serverUrl = computed(
    () => activeServerUrl.value ?? resolveDefaultServerUrl(gameStore.settings.multiplayerServerUrl)
  )

  const isHost = computed(() =>
    Boolean(snapshot.value && localSeatId.value && snapshot.value.hostSeatId === localSeatId.value)
  )

  const timeLeftSec = computed<number | null>(() => {
    const deadline = snapshot.value?.phaseDeadlineMs
    if (deadline === null || deadline === undefined) return null
    const estimatedServerNow = nowMs.value + clockOffsetMs.value
    const remainingMs = Math.max(0, deadline - estimatedServerNow)
    return Math.ceil(remainingMs / 1000)
  })

  const canBet = computed(() =>
    Boolean(
      inRoom.value &&
        !reconnecting.value &&
        snapshot.value?.phase === 'betting' &&
        localSeat.value
    )
  )

  const canDeal = computed(() => {
    if (!inRoom.value || reconnecting.value || !snapshot.value || !localSeat.value) return false
    if (snapshot.value.phase === 'round-over') return true
    if (snapshot.value.phase !== 'betting') return false

    const { minBet, maxBet } = activeLounge.value
    if (hasValidSeatWager(localSeat.value, minBet, maxBet)) {
      return true
    }

    const localSideBets = sumSeatSideBets(localSeat.value)
    if (localSeat.value.stagedBet === 0 && localSideBets === 0) {
      return snapshot.value.seats.some(
        (seat) =>
          seat.seatId !== localSeatId.value &&
          seat.connected &&
          hasValidSeatWager(seat, minBet, maxBet)
      )
    }

    return false
  })

  const activeHand = computed<PublicPlayerHand | null>(() => {
    if (!snapshot.value || !localSeat.value) return null
    if (snapshot.value.phase !== 'player-turns') return null
    if (snapshot.value.activeTurnSeatId !== localSeatId.value) return null
    return localSeat.value.hands[snapshot.value.activeHandIndex] ?? null
  })

  const canAct = computed(() =>
    Boolean(
      inRoom.value &&
        !reconnecting.value &&
        snapshot.value?.phase === 'player-turns' &&
        snapshot.value.activeTurnSeatId === localSeatId.value &&
        activeHand.value &&
        !activeHand.value.isStood
    )
  )

  const allowHit = computed(() => {
    if (!canAct.value || !activeHand.value) return false
    if (activeHand.value.isSplitAces) return false
    const ev = evaluateHand(toEvaluatableCards(activeHand.value.cards), {
      isSplit: activeHand.value.isSplit
    })
    return ev.total < 21
  })

  const allowStand = computed(() => canAct.value)

  const allowDouble = computed(() => {
    if (!canAct.value || !activeHand.value || !localSeat.value) return false
    if (activeHand.value.isSplitAces || activeHand.value.cards.length !== 2) return false
    const ev = evaluateHand(toEvaluatableCards(activeHand.value.cards), {
      isSplit: activeHand.value.isSplit
    })
    return ev.total < 21 && localSeat.value.bankroll >= activeHand.value.bet
  })

  const allowSplit = computed(() => {
    if (!canAct.value || !activeHand.value || !localSeat.value) return false
    if (activeHand.value.isSplitAces) return false
    if (localSeat.value.hands.length >= MAX_MP_SPLIT_HANDS) return false
    if (localSeat.value.bankroll < activeHand.value.bet) return false
    return evaluateHand(toEvaluatableCards(activeHand.value.cards)).canSplit
  })

  const allowInsurance = computed(() => {
    if (
      !inRoom.value ||
      reconnecting.value ||
      snapshot.value?.phase !== 'insurance' ||
      !localSeat.value
    ) {
      return false
    }
    if (localSeat.value.status !== 'active' || localSeat.value.insuranceDecided) return false
    const firstHand = localSeat.value.hands[0]
    if (!firstHand) return false
    const cost = Math.floor(firstHand.bet / 2)
    return cost > 0 && localSeat.value.bankroll >= cost
  })

  const canRebuy = computed(() =>
    Boolean(
      inRoom.value &&
        !reconnecting.value &&
        (snapshot.value?.phase === 'betting' || snapshot.value?.phase === 'round-over') &&
        localSeat.value &&
        localSeat.value.bankroll < activeLounge.value.minBet
    )
  )

  function stopCountdownTimer(): void {
    if (countdownTimer) {
      clearInterval(countdownTimer)
      countdownTimer = null
    }
  }

  function clearAllEmoteTimers(): void {
    for (const timer of emoteTimers.values()) {
      clearTimeout(timer)
    }
    emoteTimers.clear()
  }

  function clearActiveRoomState(): void {
    stopCountdownTimer()
    clearAllEmoteTimers()
    snapshot.value = null
    localSeatId.value = null
    sessionToken.value = null
    activeEmotesBySeat.value = {}
    seenChatIds.clear()
    unreadChatCount.value = 0
    chatOpen.value = false
    pingMs.value = null
    lastBetAmount.value = 0
    pendingRoundBet = 0
    roundBetCaptured = false
    clockOffsetMs.value = 0
    activeServerUrl.value = null
  }

  function syncClock(serverTimeMs: number, phaseDeadlineMs: number | null): void {
    const localNow = Date.now()
    nowMs.value = localNow
    clockOffsetMs.value = serverTimeMs - localNow

    if (phaseDeadlineMs === null) {
      stopCountdownTimer()
      return
    }

    if (phaseDeadlineMs - serverTimeMs <= 0) {
      stopCountdownTimer()
      return
    }

    if (!countdownTimer) {
      countdownTimer = setInterval(() => {
        nowMs.value = Date.now()
        const deadline = snapshot.value?.phaseDeadlineMs
        if (
          deadline === null ||
          deadline === undefined ||
          nowMs.value + clockOffsetMs.value >= deadline
        ) {
          stopCountdownTimer()
        }
      }, COUNTDOWN_TICK_MS)
      ;(countdownTimer as { unref?: () => void })?.unref?.()
    }
  }

  function showSeatEmote(seatId: string, emote: EmoteId): void {
    const existing = emoteTimers.get(seatId)
    if (existing) {
      clearTimeout(existing)
      emoteTimers.delete(seatId)
    }

    activeEmotesBySeat.value = {
      ...activeEmotesBySeat.value,
      [seatId]: emote
    }

    const timer = setTimeout(() => {
      emoteTimers.delete(seatId)
      const next = { ...activeEmotesBySeat.value }
      delete next[seatId]
      activeEmotesBySeat.value = next
    }, EMOTE_BUBBLE_TTL_MS)
    ;(timer as { unref?: () => void })?.unref?.()
    emoteTimers.set(seatId, timer)
  }

  function processRoomEvents(events: RoomEvent[]): void {
    for (const ev of events) {
      if (ev.kind === 'sound' && ev.sound) {
        playRoomSound(ev.sound)
      } else if (ev.kind === 'emote' && ev.seatId && ev.emote) {
        showSeatEmote(ev.seatId, ev.emote)
      }
    }
  }

  function processIncomingChat(chat: ChatMessage[]): void {
    for (const msg of chat) {
      if (seenChatIds.has(msg.id)) continue
      seenChatIds.add(msg.id)
      if (!chatOpen.value && msg.seatId !== localSeatId.value) {
        unreadChatCount.value += 1
      }
    }
  }

  function syncLastBetFromSnapshot(nextSnapshot: PublicRoomSnapshot, _prevPhase: MpRoomPhase | null): void {
    const seat = nextSnapshot.seats.find((s) => s.seatId === localSeatId.value)
    if (!seat) return

    if (nextSnapshot.phase === 'betting') {
      roundBetCaptured = false
      pendingRoundBet = seat.stagedBet
      return
    }

    if (seat.status === 'active' && seat.hands.length > 0 && !roundBetCaptured) {
      if (pendingRoundBet > 0) {
        lastBetAmount.value = pendingRoundBet
      } else {
        const first = seat.hands[0]
        const base = first.isDoubled ? Math.floor(first.bet / 2) : first.bet
        if (base > 0) {
          lastBetAmount.value = base
        }
      }
      pendingRoundBet = 0
      roundBetCaptured = true
    }
  }

  function handleTransportOpen(): void {
    if (pendingHandshake) {
      const msg = pendingHandshake
      pendingHandshake = null
      client.send(msg)
    }
  }

  function handleTransportError(): void {
    if (!inRoom.value && !reconnecting.value) {
      connecting.value = false
      pendingHandshake = null
      errorMessage.value = translateMpError(gameStore.settings.locale, 'CONNECTION_FAILED')
    }
  }

  function handleTransportClose(info: MultiplayerClientCloseInfo): void {
    if (info.intentional) return
    if (info.willReconnect) {
      reconnecting.value = true
      return
    }

    const prevError = errorMessage.value
    if (info.code === 4000) {
      $resetSession()
      errorMessage.value = translateMpError(gameStore.settings.locale, 'SESSION_EXPIRED')
      return
    }

    connecting.value = false
    reconnecting.value = false
    pendingHandshake = null
    pendingSessionNickname = null
    clearActiveRoomState()
    if (!prevError) {
      errorMessage.value = translateMpError(
        gameStore.settings.locale,
        info.code === 4001 ? 'SESSION_EXPIRED' : 'CONNECTION_FAILED'
      )
    }
  }

  const client = new MultiplayerClient({
    onOpen: handleTransportOpen,
    onMessage: applyServerMessage,
    onError: handleTransportError,
    onClose: handleTransportClose,
    onPingChange: (rtt) => {
      pingMs.value = rtt
    },
    onReconnectingChange: (isReconnecting) => {
      reconnecting.value = isReconnecting
    }
  })

  function persistMultiplayerSettings(nickname: string, url: string): void {
    const patch: Partial<GameSettings> = {}
    if (nickname !== gameStore.settings.multiplayerNickname) {
      patch.multiplayerNickname = nickname
    }
    if (url !== gameStore.settings.multiplayerServerUrl) {
      patch.multiplayerServerUrl = url
    }
    if (Object.keys(patch).length > 0) {
      gameStore.updateSettings(patch)
    }
  }

  function connectAndSendHandshake(url: string, nickname: string, handshake: ClientMessage): void {
    if (inRoom.value) {
      client.send({ type: 'leave_room' })
      client.setReconnectSession(null)
      clearActiveRoomState()
    }

    activeServerUrl.value = url
    connecting.value = true
    reconnecting.value = false
    pendingSessionNickname = nickname

    if (client.isOpenTo(url)) {
      pendingHandshake = null
      client.send(handshake)
      return
    }

    pendingHandshake = handshake
    client.connect(url)
  }

  function applyServerMessage(msg: ServerMessage): void {
    switch (msg.type) {
      case 'welcome': {
        const wasSameRoom =
          snapshot.value?.roomCode === msg.snapshot.roomCode && localSeatId.value === msg.seatId
        const prevPhase = snapshot.value?.phase ?? null

        connecting.value = false
        reconnecting.value = false
        errorMessage.value = null
        localSeatId.value = msg.seatId
        sessionToken.value = msg.sessionToken
        snapshot.value = msg.snapshot

        syncClock(msg.serverTime ?? msg.snapshot.serverNowMs, msg.snapshot.phaseDeadlineMs)

        if (!wasSameRoom) {
          seenChatIds.clear()
          for (const chatMsg of msg.snapshot.chat) {
            seenChatIds.add(chatMsg.id)
          }
          unreadChatCount.value = 0
        } else {
          processIncomingChat(msg.snapshot.chat)
        }

        syncLastBetFromSnapshot(msg.snapshot, prevPhase)

        const resolvedNickname =
          localSeat.value?.nickname ??
          pendingSessionNickname ??
          sanitizeNickname(gameStore.settings.multiplayerNickname)
        if (resolvedNickname) {
          client.setReconnectSession({
            roomCode: msg.snapshot.roomCode,
            nickname: resolvedNickname,
            sessionToken: msg.sessionToken
          })
        }
        pendingSessionNickname = null
        break
      }

      case 'room_state': {
        const prevPhase = snapshot.value?.phase ?? null
        reconnecting.value = false
        snapshot.value = msg.snapshot
        syncClock(msg.serverTime ?? msg.snapshot.serverNowMs, msg.snapshot.phaseDeadlineMs)
        processIncomingChat(msg.snapshot.chat)
        syncLastBetFromSnapshot(msg.snapshot, prevPhase)

        if (msg.events && msg.events.length > 0) {
          processRoomEvents(msg.events)
        }
        break
      }

      case 'pong': {
        pingMs.value = Math.max(0, Date.now() - msg.clientTime)
        break
      }

      case 'error': {
        connecting.value = false
        errorMessage.value = translateMpError(gameStore.settings.locale, msg.code)

        if (
          msg.code === 'SESSION_EXPIRED' ||
          (reconnecting.value && (msg.code === 'ROOM_NOT_FOUND' || msg.code === 'ROOM_FULL'))
        ) {
          reconnecting.value = false
          pendingHandshake = null
          client.setReconnectSession(null)
          client.disconnect()
          clearActiveRoomState()
        }
        break
      }
    }
  }

  function createRoom(options: CreateRoomOptions): void {
    clearError()
    const nickname = sanitizeNickname(options.nickname ?? gameStore.settings.multiplayerNickname)
    if (!nickname) {
      errorMessage.value = translateMpError(gameStore.settings.locale, 'INVALID_PAYLOAD')
      return
    }

    const url = (options.serverUrl?.trim() || serverUrl.value).trim()
    if (!isValidWsUrl(url)) {
      errorMessage.value = translateMpError(gameStore.settings.locale, 'CONNECTION_FAILED')
      return
    }

    persistMultiplayerSettings(nickname, url)
    connectAndSendHandshake(url, nickname, {
      type: 'create_room',
      nickname,
      loungeId: options.loungeId,
      startingBankroll: options.startingBankroll,
      maxSeats: options.maxSeats,
      fillWithAi: options.fillWithAi
    })
  }

  function joinRoom(
    input: JoinRoomOptions | string,
    nicknameArg?: string,
    serverUrlArg?: string
  ): void {
    const opts: JoinRoomOptions =
      typeof input === 'string'
        ? { roomCode: input, nickname: nicknameArg, serverUrl: serverUrlArg }
        : input

    clearError()
    const roomCode = normalizeRoomCode(opts.roomCode)
    if (!/^[A-Z0-9]{1,16}$/.test(roomCode)) {
      errorMessage.value = translateMpError(gameStore.settings.locale, 'INVALID_PAYLOAD')
      return
    }

    const nickname = sanitizeNickname(opts.nickname ?? gameStore.settings.multiplayerNickname)
    if (!nickname) {
      errorMessage.value = translateMpError(gameStore.settings.locale, 'INVALID_PAYLOAD')
      return
    }

    const url = (opts.serverUrl?.trim() || serverUrl.value).trim()
    if (!isValidWsUrl(url)) {
      errorMessage.value = translateMpError(gameStore.settings.locale, 'CONNECTION_FAILED')
      return
    }

    persistMultiplayerSettings(nickname, url)
    const msg: ClientMessage = opts.sessionToken
      ? { type: 'join_room', roomCode, nickname, sessionToken: opts.sessionToken }
      : { type: 'join_room', roomCode, nickname }

    connectAndSendHandshake(url, nickname, msg)
  }

  function cancelConnecting(): void {
    if (!connecting.value || inRoom.value) return
    pendingHandshake = null
    pendingSessionNickname = null
    connecting.value = false
    reconnecting.value = false
    errorMessage.value = null
    activeServerUrl.value = null
    client.setReconnectSession(null)
    client.disconnect()
  }

  function leaveRoom(): void {
    if (client.isOpen() && inRoom.value) {
      client.send({ type: 'leave_room' })
    }
    pendingHandshake = null
    pendingSessionNickname = null
    connecting.value = false
    reconnecting.value = false
    errorMessage.value = null
    client.setReconnectSession(null)
    client.disconnect()
    clearActiveRoomState()
  }

  function getAvailableForMainBet(seat: PublicPlayerSeat): number {
    return Math.max(0, seat.bankroll - sumSeatSideBets(seat))
  }

  function sendInRoom(msg: ClientMessage): boolean {
    if (!inRoom.value || reconnecting.value || !client.isOpen()) return false
    return client.send(msg)
  }

  function addChip(amount: number): void {
    if (!canBet.value || !localSeat.value) return
    if (!Number.isInteger(amount) || amount <= 0) return
    const maxAllowed = Math.min(
      getAvailableForMainBet(localSeat.value),
      activeLounge.value.maxBet
    )
    if (localSeat.value.stagedBet + amount > maxAllowed) return
    sendInRoom({ type: 'add_chip', amount })
  }

  function setBet(amount: number): void {
    if (!canBet.value || !localSeat.value) return
    if (!Number.isFinite(amount)) return
    const maxAllowed = Math.min(
      getAvailableForMainBet(localSeat.value),
      activeLounge.value.maxBet
    )
    const clamped = Math.max(0, Math.min(Math.floor(amount), maxAllowed))
    sendInRoom({ type: 'set_bet', amount: clamped })
  }

  function clearBet(): void {
    if (!canBet.value || !localSeat.value) return
    if (!sendInRoom({ type: 'set_bet', amount: 0 })) return
    if (localSeat.value.stagedSideBets.perfectPairs > 0) {
      sendInRoom({ type: 'set_side_bet', sideBet: 'perfectPairs', action: 'clear' })
    }
    if (localSeat.value.stagedSideBets.twentyOnePlusThree > 0) {
      sendInRoom({ type: 'set_side_bet', sideBet: 'twentyOnePlusThree', action: 'clear' })
    }
  }

  function rebet(): void {
    if (!canBet.value || !localSeat.value || lastBetAmount.value <= 0) return
    const maxAllowed = Math.min(
      getAvailableForMainBet(localSeat.value),
      activeLounge.value.maxBet
    )
    const amount = Math.min(lastBetAmount.value, maxAllowed)
    if (amount <= 0) return
    sendInRoom({ type: 'set_bet', amount })
  }

  function doubleBet(): void {
    if (!canBet.value || !localSeat.value) return
    const base = localSeat.value.stagedBet > 0 ? localSeat.value.stagedBet : lastBetAmount.value
    if (base <= 0) return
    const maxAllowed = Math.min(
      getAvailableForMainBet(localSeat.value),
      activeLounge.value.maxBet
    )
    const amount = Math.min(base * 2, maxAllowed)
    if (amount <= 0) return
    sendInRoom({ type: 'set_bet', amount })
  }

  function allIn(): void {
    if (!canBet.value || !localSeat.value) return
    const maxAllowed = Math.min(
      getAvailableForMainBet(localSeat.value),
      activeLounge.value.maxBet
    )
    if (maxAllowed <= 0) return
    sendInRoom({ type: 'set_bet', amount: maxAllowed })
  }

  function toggleReady(): void {
    if (!inRoom.value || reconnecting.value || !snapshot.value || !localSeat.value) return
    if (snapshot.value.phase !== 'betting' && snapshot.value.phase !== 'round-over') return
    const nextReady = !localSeat.value.ready
    if (snapshot.value.phase === 'betting' && nextReady && !canDeal.value) return
    sendInRoom({ type: 'set_ready', ready: nextReady })
  }

  function toggleSideBet(type: SideBetType, action: 'add' | 'clear'): void {
    if (!canBet.value || !localSeat.value) return
    if (action === 'add') {
      const step = activeLounge.value.chips[0]
      const remaining = getAvailableForMainBet(localSeat.value) - localSeat.value.stagedBet
      if (remaining < step) return
      if (localSeat.value.stagedSideBets[type] + step > activeLounge.value.maxSideBet) return
    }
    sendInRoom({ type: 'set_side_bet', sideBet: type, action })
  }

  function chooseInsurance(take: boolean): void {
    if (
      !inRoom.value ||
      reconnecting.value ||
      snapshot.value?.phase !== 'insurance' ||
      !localSeat.value
    ) {
      return
    }
    if (localSeat.value.status !== 'active' || localSeat.value.insuranceDecided) return
    if (take && !allowInsurance.value) return
    sendInRoom({ type: 'insurance_decision', take })
  }

  function hit(): void {
    if (!allowHit.value) return
    sendInRoom({ type: 'player_action', action: 'hit' })
  }

  function stand(): void {
    if (!allowStand.value) return
    sendInRoom({ type: 'player_action', action: 'stand' })
  }

  function doubleDown(): void {
    if (!allowDouble.value) return
    sendInRoom({ type: 'player_action', action: 'double' })
  }

  function split(): void {
    if (!allowSplit.value) return
    sendInRoom({ type: 'player_action', action: 'split' })
  }

  function rebuy(): void {
    if (!canRebuy.value) return
    sendInRoom({ type: 'rebuy' })
  }

  function sendEmote(emote: EmoteId): void {
    if (!inRoom.value || reconnecting.value || !client.isOpen()) return
    if (!(EMOTE_IDS as readonly string[]).includes(emote)) return
    sendInRoom({ type: 'send_emote', emote })
  }

  function sendChat(text: string): void {
    if (!inRoom.value || reconnecting.value || !client.isOpen() || typeof text !== 'string') return
    const cleaned = text.replace(/[\u0000-\u001F\u007F]/g, ' ').trim()
    if (!cleaned) return
    const clamped = cleaned.slice(0, MAX_CHAT_LENGTH).trim()
    if (!clamped) return
    sendInRoom({ type: 'send_chat', text: clamped })
  }

  function setChatOpen(open: boolean): void {
    chatOpen.value = open
    if (open) {
      unreadChatCount.value = 0
    }
  }

  function clearError(): void {
    errorMessage.value = null
  }

  function $resetSession(): void {
    pendingHandshake = null
    pendingSessionNickname = null
    connecting.value = false
    reconnecting.value = false
    errorMessage.value = null
    client.setReconnectSession(null)
    client.disconnect()
    clearActiveRoomState()
  }

  return {
    snapshot,
    localSeatId,
    sessionToken,
    inRoom,
    connecting,
    reconnecting,
    errorMessage,
    localSeat,
    otherSeats,
    activeLounge,
    activeEmotesBySeat,
    unreadChatCount,
    chatOpen,
    pingMs,
    timeLeftSec,
    serverUrl,
    isHost,
    canBet,
    canDeal,
    canAct,
    activeHand,
    allowHit,
    allowStand,
    allowDouble,
    allowSplit,
    allowInsurance,
    canRebuy,
    lastBetAmount,
    createRoom,
    joinRoom,
    cancelConnecting,
    leaveRoom,
    addChip,
    setBet,
    clearBet,
    rebet,
    doubleBet,
    allIn,
    toggleReady,
    toggleSideBet,
    chooseInsurance,
    hit,
    stand,
    doubleDown,
    split,
    rebuy,
    sendEmote,
    sendChat,
    setChatOpen,
    clearError,
    applyServerMessage,
    $resetSession
  }
})
