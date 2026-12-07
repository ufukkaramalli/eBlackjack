import { getLoungeDefinition, isLoungeId } from '../engine/lounges'
import type {
  AiSeatState,
  HandOutcome,
  LoungeId,
  Rank,
  SideBetSettlement,
  SideBetType,
  SideBetWagers,
  Suit
} from '../types'

export const EMOTE_IDS = ['clap', 'fire', 'shock', 'drink', 'skull', 'card'] as const
export type EmoteId = (typeof EMOTE_IDS)[number]

export const MAX_MP_PAYLOAD_BYTES = 4096
export const MAX_CHAT_LENGTH = 140
export const MAX_NICKNAME_LENGTH = 18
export const MAX_CHAT_HISTORY = 40
export const MIN_MP_SEATS = 2
export const MAX_MP_SEATS = 5
export const STARTING_BANKROLL_OPTIONS = [500, 1000, 2500, 5000] as const

export const PLAYER_ACTIONS = ['hit', 'stand', 'double', 'split'] as const
export type MpPlayerAction = (typeof PLAYER_ACTIONS)[number]

export const SIDE_BET_TYPES: readonly SideBetType[] = [
  'perfectPairs',
  'twentyOnePlusThree'
] as const

export type MpRoomPhase =
  | 'betting'
  | 'dealing'
  | 'insurance'
  | 'player-turns'
  | 'ai-turns'
  | 'dealer-turn'
  | 'round-over'

export interface PublicCard {
  id: string
  faceUp: boolean
  rank?: Rank
  suit?: Suit
}

export interface PublicPlayerHand {
  id: string
  cards: PublicCard[]
  bet: number
  isSplit: boolean
  isDoubled: boolean
  isStood: boolean
  isSplitAces: boolean
  outcome: HandOutcome
  payout: number
}

export interface PublicPlayerSeat {
  seatId: string
  seatIndex: number
  nickname: string
  connected: boolean
  bankroll: number
  rebuys: number
  netProfit: number
  stagedBet: number
  stagedSideBets: SideBetWagers
  sideBetResults: SideBetSettlement[]
  hands: PublicPlayerHand[]
  insuranceBet: number
  insuranceOutcome: 'none' | 'won' | 'lost'
  insuranceDecided: boolean
  ready: boolean
  status: 'active' | 'spectating'
}

export interface ChatMessage {
  id: string
  seatId: string
  nickname: string
  text: string
  timestamp: number
}

export type RoomSoundKind = 'card' | 'chip' | 'knock' | 'flip' | 'shuffle' | 'blackjack'

export interface RoomEvent {
  id: string
  kind: 'sound' | 'emote'
  seatId?: string
  sound?: RoomSoundKind
  emote?: EmoteId
}

export interface ScoreboardEntry {
  seatId: string
  nickname: string
  bankroll: number
  rebuys: number
  netProfit: number
  connected: boolean
}

export interface PublicRoomSnapshot {
  roomCode: string
  hostSeatId: string
  loungeId: LoungeId
  startingBankroll: number
  maxSeats: number
  fillWithAi: boolean
  phase: MpRoomPhase
  phaseDeadlineMs: number | null
  serverNowMs: number
  shoeRemaining: number
  shoeSize: number
  reshuffledThisRound: boolean
  activeTurnSeatId: string | null
  activeHandIndex: number
  dealerCards: PublicCard[]
  seats: PublicPlayerSeat[]
  aiSeats: AiSeatState[]
  chat: ChatMessage[]
  scoreboard: ScoreboardEntry[]
}

export type MultiplayerErrorCode =
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'INVALID_PAYLOAD'
  | 'PAYLOAD_TOO_LARGE'
  | 'NOT_IN_ROOM'
  | 'NOT_YOUR_TURN'
  | 'INVALID_ACTION'
  | 'INSUFFICIENT_FUNDS'
  | 'RATE_LIMITED'
  | 'SERVER_FULL'
  | 'SESSION_EXPIRED'

export type ClientMessage =
  | {
      type: 'create_room'
      nickname: string
      loungeId: LoungeId
      startingBankroll: number
      maxSeats: number
      fillWithAi: boolean
    }
  | {
      type: 'join_room'
      roomCode: string
      nickname: string
      sessionToken?: string
    }
  | { type: 'leave_room' }
  | { type: 'add_chip'; amount: number }
  | { type: 'set_bet'; amount: number }
  | { type: 'set_side_bet'; sideBet: SideBetType; action: 'add' | 'clear' }
  | { type: 'set_ready'; ready: boolean }
  | { type: 'insurance_decision'; take: boolean }
  | { type: 'player_action'; action: MpPlayerAction }
  | { type: 'rebuy' }
  | { type: 'send_emote'; emote: EmoteId }
  | { type: 'send_chat'; text: string }
  | { type: 'ping'; clientTime: number }

export type ServerMessage =
  | {
      type: 'welcome'
      seatId: string
      sessionToken: string
      snapshot: PublicRoomSnapshot
      serverTime: number
    }
  | {
      type: 'room_state'
      snapshot: PublicRoomSnapshot
      events?: RoomEvent[]
      serverTime: number
    }
  | {
      type: 'error'
      code: MultiplayerErrorCode
      message: string
    }
  | {
      type: 'pong'
      clientTime: number
      serverTime: number
    }

export type ParseClientMessageResult =
  | { ok: true; msg: ClientMessage }
  | { ok: false; code: MultiplayerErrorCode; message: string }

const textEncoder = new TextEncoder()

/** Normalize user-entered room codes by stripping optional E21- prefix, spaces, and hyphens. */
export function normalizeRoomCode(raw: string): string {
  if (typeof raw !== 'string') return ''
  return raw
    .trim()
    .toUpperCase()
    .replace(/^E21-/, '')
    .replace(/[\s-]+/g, '')
}

/** Trim control characters and whitespace from a nickname and clamp to 1..18 characters. */
export function sanitizeNickname(raw: string): string | null {
  if (typeof raw !== 'string') return null
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim()
  if (!cleaned) return null
  const clamped = cleaned.slice(0, MAX_NICKNAME_LENGTH).trim()
  return clamped.length > 0 ? clamped : null
}

/** Validate that a server endpoint URL uses ws:// or wss:// and includes a hostname. */
export function isValidWsUrl(url: string): boolean {
  if (typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed) return false
  try {
    const parsed = new URL(trimmed)
    return (parsed.protocol === 'ws:' || parsed.protocol === 'wss:') && parsed.hostname.length > 0
  } catch {
    return false
  }
}

function invalidPayload(message: string): ParseClientMessageResult {
  return { ok: false, code: 'INVALID_PAYLOAD', message }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function isNonNegativeFinite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function parseCreateRoom(data: Record<string, unknown>): ParseClientMessageResult {
  const nickname = sanitizeNickname(data.nickname as string)
  if (!nickname) return invalidPayload('Invalid nickname')

  if (!isLoungeId(data.loungeId)) return invalidPayload('Invalid loungeId')

  if (
    typeof data.startingBankroll !== 'number' ||
    !(STARTING_BANKROLL_OPTIONS as readonly number[]).includes(data.startingBankroll)
  ) {
    return invalidPayload('Invalid startingBankroll')
  }

  if (data.startingBankroll < getLoungeDefinition(data.loungeId).minBet) {
    return invalidPayload('Starting bankroll below lounge minimum bet')
  }

  if (
    typeof data.maxSeats !== 'number' ||
    !Number.isInteger(data.maxSeats) ||
    data.maxSeats < MIN_MP_SEATS ||
    data.maxSeats > MAX_MP_SEATS
  ) {
    return invalidPayload('Invalid maxSeats')
  }

  if (typeof data.fillWithAi !== 'boolean') {
    return invalidPayload('Invalid fillWithAi')
  }

  return {
    ok: true,
    msg: {
      type: 'create_room',
      nickname,
      loungeId: data.loungeId,
      startingBankroll: data.startingBankroll,
      maxSeats: data.maxSeats,
      fillWithAi: data.fillWithAi
    }
  }
}

function parseJoinRoom(data: Record<string, unknown>): ParseClientMessageResult {
  if (typeof data.roomCode !== 'string') return invalidPayload('Invalid roomCode')
  const roomCode = normalizeRoomCode(data.roomCode)
  if (!/^[A-Z0-9]{1,16}$/.test(roomCode)) {
    return invalidPayload('Invalid roomCode')
  }

  const nickname = sanitizeNickname(data.nickname as string)
  if (!nickname) return invalidPayload('Invalid nickname')

  if (data.sessionToken !== undefined) {
    if (typeof data.sessionToken !== 'string') {
      return invalidPayload('Invalid sessionToken')
    }
    const token = data.sessionToken.trim()
    if (!token || token.length > 128) {
      return invalidPayload('Invalid sessionToken')
    }
    return {
      ok: true,
      msg: { type: 'join_room', roomCode, nickname, sessionToken: token }
    }
  }

  return {
    ok: true,
    msg: { type: 'join_room', roomCode, nickname }
  }
}

/** Parse and validate an untrusted raw WebSocket text frame into a typed ClientMessage. */
export function parseClientMessage(raw: string): ParseClientMessageResult {
  if (typeof raw !== 'string') {
    return invalidPayload('Payload must be a string')
  }

  if (textEncoder.encode(raw).length > MAX_MP_PAYLOAD_BYTES) {
    return {
      ok: false,
      code: 'PAYLOAD_TOO_LARGE',
      message: `Payload exceeds ${MAX_MP_PAYLOAD_BYTES} bytes`
    }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return invalidPayload('Malformed JSON payload')
  }

  if (!isPlainObject(parsed) || typeof parsed.type !== 'string') {
    return invalidPayload('Payload must be an object with a string type')
  }

  switch (parsed.type) {
    case 'create_room':
      return parseCreateRoom(parsed)

    case 'join_room':
      return parseJoinRoom(parsed)

    case 'leave_room':
      return { ok: true, msg: { type: 'leave_room' } }

    case 'add_chip':
      if (!isPositiveInt(parsed.amount)) return invalidPayload('Invalid chip amount')
      return { ok: true, msg: { type: 'add_chip', amount: parsed.amount } }

    case 'set_bet':
      if (!isNonNegativeInt(parsed.amount)) return invalidPayload('Invalid bet amount')
      return { ok: true, msg: { type: 'set_bet', amount: parsed.amount } }

    case 'set_side_bet':
      if (
        typeof parsed.sideBet !== 'string' ||
        !(SIDE_BET_TYPES as readonly string[]).includes(parsed.sideBet)
      ) {
        return invalidPayload('Invalid sideBet')
      }
      if (parsed.action !== 'add' && parsed.action !== 'clear') {
        return invalidPayload('Invalid side bet action')
      }
      return {
        ok: true,
        msg: {
          type: 'set_side_bet',
          sideBet: parsed.sideBet as SideBetType,
          action: parsed.action
        }
      }

    case 'set_ready':
      if (typeof parsed.ready !== 'boolean') return invalidPayload('Invalid ready flag')
      return { ok: true, msg: { type: 'set_ready', ready: parsed.ready } }

    case 'insurance_decision':
      if (typeof parsed.take !== 'boolean') return invalidPayload('Invalid insurance decision')
      return { ok: true, msg: { type: 'insurance_decision', take: parsed.take } }

    case 'player_action':
      if (
        typeof parsed.action !== 'string' ||
        !(PLAYER_ACTIONS as readonly string[]).includes(parsed.action)
      ) {
        return invalidPayload('Invalid player action')
      }
      return {
        ok: true,
        msg: { type: 'player_action', action: parsed.action as MpPlayerAction }
      }

    case 'rebuy':
      return { ok: true, msg: { type: 'rebuy' } }

    case 'send_emote':
      if (
        typeof parsed.emote !== 'string' ||
        !(EMOTE_IDS as readonly string[]).includes(parsed.emote)
      ) {
        return invalidPayload('Invalid emote')
      }
      return { ok: true, msg: { type: 'send_emote', emote: parsed.emote as EmoteId } }

    case 'send_chat': {
      if (typeof parsed.text !== 'string') return invalidPayload('Invalid chat text')
      const text = parsed.text.replace(/[\u0000-\u001F\u007F]/g, ' ').trim()
      if (!text || text.length > MAX_CHAT_LENGTH) {
        return invalidPayload('Chat text must be 1..140 non-empty characters')
      }
      return { ok: true, msg: { type: 'send_chat', text } }
    }

    case 'ping':
      if (!isNonNegativeFinite(parsed.clientTime)) return invalidPayload('Invalid clientTime')
      return { ok: true, msg: { type: 'ping', clientTime: parsed.clientTime } }

    default:
      return invalidPayload(`Unknown message type: ${parsed.type}`)
  }
}
