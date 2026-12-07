import { randomBytes } from 'node:crypto'
import {
  normalizeRoomCode,
  type ClientMessage,
  type MultiplayerErrorCode,
  type PublicRoomSnapshot,
  type RoomEvent,
  type ServerMessage
} from '../../src/shared/multiplayer/protocol'
import {
  MP_TIMERS,
  appendChat,
  appendEmote,
  applyPlayerAction,
  applyRebuy,
  buildPublicSnapshot,
  createRoomState,
  handleDisconnect as engineHandleDisconnect,
  joinRoom as engineJoinRoom,
  leaveRoom as engineLeaveRoom,
  setReady,
  stageBetAction,
  submitInsuranceDecision,
  tickRoomTimers,
  toggleSideBet,
  type EngineResult,
  type RoomInternalState
} from '../../src/shared/multiplayer/roomEngine'

export const ROOM_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
export const ROOM_CODE_LENGTH = 6
export const DEFAULT_MAX_ROOMS = 50
export const ROOM_IDLE_GC_MS = 30 * 60_000

export interface RoomClient {
  sendJson(msg: ServerMessage): void
  close(code?: number, reason?: string): void
}

export interface RoomManagerOptions {
  maxRooms?: number
}

interface ManagedRoom {
  state: RoomInternalState
}

interface ClientBinding {
  roomCode: string
  seatId: string
}

function seatKey(roomCode: string, seatId: string): string {
  return `${roomCode}:${seatId}`
}

function getNextWakeupMs(state: RoomInternalState): number | null {
  let nextMs: number | null = null
  const consider = (candidate: number | null) => {
    if (candidate === null) return
    if (nextMs === null || candidate < nextMs) {
      nextMs = candidate
    }
  }

  for (const seat of state.seats) {
    if (!seat.connected && !seat.pendingRemoval && seat.disconnectDeadlineMs !== null) {
      consider(seat.disconnectDeadlineMs)
    }
  }

  const host = state.seats.find((s) => s.seatId === state.hostSeatId)
  if (
    host &&
    !host.connected &&
    host.disconnectedAtMs !== null &&
    state.seats.some((s) => s.connected && s.seatId !== host.seatId)
  ) {
    consider(host.disconnectedAtMs + MP_TIMERS.hostGraceMs)
  }

  if (state.phaseDeadlineMs !== null) {
    consider(state.phaseDeadlineMs)
  }

  if (
    (state.phase === 'ai-turns' || state.phase === 'dealer-turn') &&
    state.nextStepAtMs !== null
  ) {
    consider(state.nextStepAtMs)
  }

  return nextMs
}

function hasVisibleStateChange(
  prev: RoomInternalState,
  next: RoomInternalState,
  events: RoomEvent[]
): boolean {
  if (events.length > 0) return true
  if (
    prev.phase !== next.phase ||
    prev.phaseDeadlineMs !== next.phaseDeadlineMs ||
    prev.hostSeatId !== next.hostSeatId ||
    prev.activeTurnSeatId !== next.activeTurnSeatId ||
    prev.activeHandIndex !== next.activeHandIndex ||
    prev.seats.length !== next.seats.length ||
    prev.dealerCards.length !== next.dealerCards.length ||
    prev.aiTurnCursor !== next.aiTurnCursor ||
    prev.aiSeats.length !== next.aiSeats.length
  ) {
    return true
  }

  for (let i = 0; i < prev.dealerCards.length; i++) {
    if (prev.dealerCards[i]?.faceUp !== next.dealerCards[i]?.faceUp) {
      return true
    }
  }

  for (let i = 0; i < prev.seats.length; i++) {
    const a = prev.seats[i]
    const b = next.seats[i]
    if (
      !b ||
      a.seatId !== b.seatId ||
      a.stagedBet !== b.stagedBet ||
      a.ready !== b.ready ||
      a.connected !== b.connected ||
      a.insuranceDecided !== b.insuranceDecided ||
      a.bankroll !== b.bankroll
    ) {
      return true
    }
  }

  for (let i = 0; i < prev.aiSeats.length; i++) {
    const a = prev.aiSeats[i]
    const b = next.aiSeats[i]
    if (
      !b ||
      a.isActive !== b.isActive ||
      a.cards.length !== b.cards.length ||
      a.lastActionKey !== b.lastActionKey
    ) {
      return true
    }
  }

  return false
}

/** Manages active multiplayer rooms, socket bindings, timers, and idle room garbage collection. */
export class RoomManager {
  private readonly maxRooms: number
  private readonly rooms = new Map<string, ManagedRoom>()
  private readonly clientBindings = new Map<RoomClient, ClientBinding>()
  private readonly seatClients = new Map<string, RoomClient>()

  constructor(options: RoomManagerOptions = {}) {
    this.maxRooms = options.maxRooms ?? DEFAULT_MAX_ROOMS
  }

  getRoomCount(): number {
    return this.rooms.size
  }

  getRoomSnapshot(roomCode: string, nowMs = Date.now()): PublicRoomSnapshot | null {
    const normalized = normalizeRoomCode(roomCode)
    const room = this.rooms.get(normalized)
    return room ? buildPublicSnapshot(room.state, nowMs) : null
  }

  /** Route a validated ClientMessage from a connected client to the room engine. */
  handleMessage(client: RoomClient, msg: ClientMessage, nowMs = Date.now()): void {
    switch (msg.type) {
      case 'ping': {
        client.sendJson({ type: 'pong', clientTime: msg.clientTime, serverTime: nowMs })
        return
      }

      case 'create_room': {
        this.handleCreateRoom(client, msg, nowMs)
        return
      }

      case 'join_room': {
        this.handleJoinRoom(client, msg, nowMs)
        return
      }

      case 'leave_room': {
        if (!this.clientBindings.has(client)) {
          this.sendError(client, 'NOT_IN_ROOM', 'Not currently in a room')
          return
        }
        this.leaveCurrentRoom(client, nowMs)
        return
      }

      default: {
        this.handleInRoomMessage(client, msg, nowMs)
      }
    }
  }

  /** Handle abrupt WebSocket disconnection, preserving the seat for 30s grace. */
  handleDisconnect(client: RoomClient, nowMs = Date.now()): void {
    const binding = this.clientBindings.get(client)
    if (!binding) return
    this.clientBindings.delete(client)

    const key = seatKey(binding.roomCode, binding.seatId)
    if (this.seatClients.get(key) !== client) {
      return
    }
    this.seatClients.delete(key)

    const room = this.rooms.get(binding.roomCode)
    if (!room) return

    const res = engineHandleDisconnect(room.state, binding.seatId, nowMs)
    if (!res.ok) return

    room.state = res.state
    this.broadcastRoomState(binding.roomCode, room.state, res.events, nowMs)
  }

  /** Advance room timers, AI/dealer beats, disconnect expirations, and 30m idle GC. */
  tick(nowMs = Date.now()): void {
    for (const [roomCode, room] of Array.from(this.rooms.entries())) {
      if (nowMs - room.state.lastActivityMs >= ROOM_IDLE_GC_MS) {
        this.expireIdleRoom(roomCode, room)
        continue
      }

      const nextWakeupMs = getNextWakeupMs(room.state)
      if (nextWakeupMs === null || nowMs < nextWakeupMs) {
        continue
      }

      const prev = room.state
      const res = tickRoomTimers(prev, nowMs)
      if (!res.ok) continue

      room.state = res.state
      const activeSeatIds = new Set(room.state.seats.map((s) => s.seatId))
      for (const oldSeat of prev.seats) {
        if (!activeSeatIds.has(oldSeat.seatId)) {
          this.unbindSeat(roomCode, oldSeat.seatId)
        }
      }

      if (room.state.seats.length === 0) {
        this.rooms.delete(roomCode)
        continue
      }

      if (hasVisibleStateChange(prev, room.state, res.events)) {
        this.broadcastRoomState(roomCode, room.state, res.events, nowMs)
      }
    }
  }

  /** Clean up all rooms and client bindings on server shutdown. */
  clear(): void {
    this.rooms.clear()
    this.clientBindings.clear()
    this.seatClients.clear()
  }

  private handleCreateRoom(
    client: RoomClient,
    msg: Extract<ClientMessage, { type: 'create_room' }>,
    nowMs: number
  ): void {
    if (this.rooms.size >= this.maxRooms) {
      this.sendError(client, 'SERVER_FULL', 'Server room capacity reached')
      return
    }

    if (this.clientBindings.has(client)) {
      this.leaveCurrentRoom(client, nowMs)
    }

    const roomCode = this.generateUniqueRoomCode()
    const state = createRoomState({
      roomCode,
      hostNickname: msg.nickname,
      loungeId: msg.loungeId,
      startingBankroll: msg.startingBankroll,
      maxSeats: msg.maxSeats,
      fillWithAi: msg.fillWithAi,
      nowMs
    })

    const hostSeat = state.seats[0]
    this.rooms.set(roomCode, { state })
    this.bindClient(client, roomCode, hostSeat.seatId)

    client.sendJson({
      type: 'welcome',
      seatId: hostSeat.seatId,
      sessionToken: hostSeat.sessionToken,
      snapshot: buildPublicSnapshot(state, nowMs),
      serverTime: nowMs
    })
  }

  private handleJoinRoom(
    client: RoomClient,
    msg: Extract<ClientMessage, { type: 'join_room' }>,
    nowMs: number
  ): void {
    const roomCode = normalizeRoomCode(msg.roomCode)
    const room = this.rooms.get(roomCode)
    if (!room) {
      this.sendError(client, 'ROOM_NOT_FOUND', 'Room not found')
      return
    }

    const prevBinding = this.clientBindings.get(client)
    if (prevBinding && prevBinding.roomCode === roomCode && !msg.sessionToken) {
      this.sendError(client, 'INVALID_ACTION', 'Already seated in this room')
      return
    }

    let res = engineJoinRoom(room.state, {
      nickname: msg.nickname,
      nowMs,
      sessionToken: msg.sessionToken
    })

    if (!res.ok) {
      this.sendError(client, res.code, res.message)
      return
    }

    if (prevBinding && prevBinding.roomCode === roomCode && prevBinding.seatId !== res.seatId) {
      this.leaveCurrentRoom(client, nowMs)
      const refreshedRoom = this.rooms.get(roomCode)
      if (!refreshedRoom) {
        this.sendError(client, 'ROOM_NOT_FOUND', 'Room not found')
        return
      }
      const reRes = engineJoinRoom(refreshedRoom.state, {
        nickname: msg.nickname,
        nowMs,
        sessionToken: msg.sessionToken
      })
      if (!reRes.ok) {
        this.sendError(client, reRes.code, reRes.message)
        return
      }
      res = reRes
    } else if (prevBinding && prevBinding.roomCode !== roomCode) {
      this.leaveCurrentRoom(client, nowMs)
    }

    room.state = res.state

    const key = seatKey(roomCode, res.seatId)
    const existingClient = this.seatClients.get(key)
    if (existingClient && existingClient !== client) {
      this.clientBindings.delete(existingClient)
      this.seatClients.delete(key)
      existingClient.close(4000, 'Session replaced by new connection')
    }

    this.bindClient(client, roomCode, res.seatId)

    const snapshot = buildPublicSnapshot(room.state, nowMs)
    client.sendJson({
      type: 'welcome',
      seatId: res.seatId,
      sessionToken: res.sessionToken,
      snapshot,
      serverTime: nowMs
    })

    this.broadcastRoomState(roomCode, room.state, res.events, nowMs, client)
  }

  private handleInRoomMessage(
    client: RoomClient,
    msg: Exclude<ClientMessage, { type: 'ping' | 'create_room' | 'join_room' | 'leave_room' }>,
    nowMs: number
  ): void {
    const binding = this.clientBindings.get(client)
    if (!binding) {
      this.sendError(client, 'NOT_IN_ROOM', 'Join or create a room first')
      return
    }

    const room = this.rooms.get(binding.roomCode)
    if (!room) {
      this.clientBindings.delete(client)
      this.seatClients.delete(seatKey(binding.roomCode, binding.seatId))
      this.sendError(client, 'ROOM_NOT_FOUND', 'Room no longer exists')
      return
    }

    let res: EngineResult
    switch (msg.type) {
      case 'add_chip':
        res = stageBetAction(room.state, binding.seatId, { type: 'add', amount: msg.amount }, nowMs)
        break
      case 'set_bet':
        res = stageBetAction(room.state, binding.seatId, { type: 'set', amount: msg.amount }, nowMs)
        break
      case 'set_side_bet':
        res = toggleSideBet(room.state, binding.seatId, msg.sideBet, msg.action, nowMs)
        break
      case 'set_ready':
        res = setReady(room.state, binding.seatId, msg.ready, nowMs)
        break
      case 'insurance_decision':
        res = submitInsuranceDecision(room.state, binding.seatId, msg.take, nowMs)
        break
      case 'player_action':
        res = applyPlayerAction(room.state, binding.seatId, msg.action, nowMs)
        break
      case 'rebuy':
        res = applyRebuy(room.state, binding.seatId, nowMs)
        break
      case 'send_emote':
        res = appendEmote(room.state, binding.seatId, msg.emote, nowMs)
        break
      case 'send_chat':
        res = appendChat(room.state, binding.seatId, msg.text, nowMs)
        break
    }

    if (!res.ok) {
      this.sendError(client, res.code, res.message)
      return
    }

    room.state = res.state
    if (room.state.seats.length === 0) {
      this.rooms.delete(binding.roomCode)
      return
    }

    this.broadcastRoomState(binding.roomCode, room.state, res.events, nowMs)
  }

  private leaveCurrentRoom(client: RoomClient, nowMs: number): void {
    const binding = this.clientBindings.get(client)
    if (!binding) return

    this.clientBindings.delete(client)
    const key = seatKey(binding.roomCode, binding.seatId)
    if (this.seatClients.get(key) === client) {
      this.seatClients.delete(key)
    }

    const room = this.rooms.get(binding.roomCode)
    if (!room) return

    const res = engineLeaveRoom(room.state, binding.seatId, nowMs)
    if (!res.ok) return

    room.state = res.state
    if (room.state.seats.length === 0) {
      this.rooms.delete(binding.roomCode)
      return
    }

    this.broadcastRoomState(binding.roomCode, room.state, res.events, nowMs)
  }

  private expireIdleRoom(roomCode: string, room: ManagedRoom): void {
    for (const seat of room.state.seats) {
      const key = seatKey(roomCode, seat.seatId)
      const client = this.seatClients.get(key)
      if (client) {
        this.clientBindings.delete(client)
        this.seatClients.delete(key)
        this.sendError(client, 'SESSION_EXPIRED', 'Room closed due to inactivity')
        client.close(4001, 'Room idle timeout')
      }
    }
    this.rooms.delete(roomCode)
  }

  private bindClient(client: RoomClient, roomCode: string, seatId: string): void {
    this.clientBindings.set(client, { roomCode, seatId })
    this.seatClients.set(seatKey(roomCode, seatId), client)
  }

  private unbindSeat(roomCode: string, seatId: string): void {
    const key = seatKey(roomCode, seatId)
    const client = this.seatClients.get(key)
    if (client) {
      this.clientBindings.delete(client)
      this.seatClients.delete(key)
    }
  }

  private broadcastRoomState(
    roomCode: string,
    state: RoomInternalState,
    events: RoomEvent[],
    nowMs: number,
    excludeClient?: RoomClient
  ): void {
    const snapshot = buildPublicSnapshot(state, nowMs)
    const msg: ServerMessage =
      events.length > 0
        ? { type: 'room_state', snapshot, events, serverTime: nowMs }
        : { type: 'room_state', snapshot, serverTime: nowMs }

    for (const seat of state.seats) {
      if (!seat.connected) continue
      const target = this.seatClients.get(seatKey(roomCode, seat.seatId))
      if (target && target !== excludeClient) {
        target.sendJson(msg)
      }
    }
  }

  private sendError(client: RoomClient, code: MultiplayerErrorCode, message: string): void {
    client.sendJson({ type: 'error', code, message })
  }

  private generateUniqueRoomCode(): string {
    for (let attempt = 0; attempt < 128; attempt++) {
      const bytes = randomBytes(ROOM_CODE_LENGTH)
      let code = ''
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
        code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length]
      }
      if (!this.rooms.has(code)) {
        return code
      }
    }
    throw new Error('Failed to generate unique room code')
  }
}
