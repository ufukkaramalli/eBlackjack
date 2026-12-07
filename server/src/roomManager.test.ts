import { afterEach, describe, expect, it } from 'vitest'
import WebSocket from 'ws'
import type { PublicRoomSnapshot, ServerMessage } from '../../src/shared/multiplayer/protocol'
import { MP_TIMERS } from '../../src/shared/multiplayer/roomEngine'
import { createMultiplayerServer } from './index'
import { ROOM_IDLE_GC_MS, RoomManager, type RoomClient } from './roomManager'

function connectWs(url: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    ws.once('open', () => resolve(ws))
    ws.once('error', reject)
  })
}

function nextMsg(
  ws: WebSocket,
  predicate?: (m: Record<string, unknown>) => boolean,
  timeoutMs = 5000
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMsg)
      reject(new Error('Timed out waiting for WebSocket message'))
    }, timeoutMs)

    const onMsg = (raw: WebSocket.RawData) => {
      const parsed = JSON.parse(raw.toString()) as Record<string, unknown>
      if (!predicate || predicate(parsed)) {
        clearTimeout(timer)
        ws.off('message', onMsg)
        resolve(parsed)
      }
    }
    ws.on('message', onMsg)
  })
}

function createBufferedClient(ws: WebSocket) {
  const queue: ServerMessage[] = []
  const waiters: Array<{
    predicate: (msg: ServerMessage) => boolean
    resolve: (msg: ServerMessage) => void
    reject: (err: Error) => void
    timer: ReturnType<typeof setTimeout>
  }> = []

  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString()) as ServerMessage
    const waiterIdx = waiters.findIndex((w) => w.predicate(msg))
    if (waiterIdx >= 0) {
      const [waiter] = waiters.splice(waiterIdx, 1)
      clearTimeout(waiter.timer)
      waiter.resolve(msg)
      return
    }
    queue.push(msg)
  })

  return {
    waitFor(predicate: (msg: ServerMessage) => boolean, timeoutMs = 5000): Promise<ServerMessage> {
      const queuedIdx = queue.findIndex(predicate)
      if (queuedIdx >= 0) {
        return Promise.resolve(queue.splice(queuedIdx, 1)[0])
      }
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          const idx = waiters.findIndex((w) => w.resolve === resolve)
          if (idx >= 0) waiters.splice(idx, 1)
          reject(new Error('Timed out waiting for buffered WebSocket message'))
        }, timeoutMs)
        waiters.push({ predicate, resolve, reject, timer })
      })
    }
  }
}

function createMockRoomClient() {
  const sent: ServerMessage[] = []
  let closed = false
  const client: RoomClient = {
    sendJson(msg) {
      sent.push(msg)
    },
    close() {
      closed = true
    }
  }
  return {
    client,
    sent,
    isClosed: () => closed
  }
}

describe('multiplayer WebSocket server', () => {
  let closeServer: (() => Promise<void>) | null = null

  afterEach(async () => {
    if (closeServer) {
      await closeServer()
      closeServer = null
    }
  })

  it('serves /health, creates and joins a room over WS, and supports sessionToken reconnect', async () => {
    const srv = await createMultiplayerServer({ port: 0, maxRooms: 5 })
    closeServer = srv.close
    const baseUrl = `http://127.0.0.1:${srv.port}`
    const wsUrl = `ws://127.0.0.1:${srv.port}/ws`

    const health = await fetch(`${baseUrl}/health`)
    expect(health.status).toBe(200)
    expect(await health.json()).toMatchObject({ ok: true, rooms: 0, clients: 0 })

    const ws1 = await connectWs(wsUrl)
    const pWelcome1 = nextMsg(ws1, (m) => m.type === 'welcome')
    ws1.send(
      JSON.stringify({
        type: 'create_room',
        nickname: 'Host',
        loungeId: 'lounge',
        startingBankroll: 1000,
        maxSeats: 3,
        fillWithAi: false
      })
    )
    const w1 = await pWelcome1
    const snap1 = w1.snapshot as { roomCode: string; seats: { seatId: string }[] }
    expect(snap1.roomCode).toHaveLength(6)
    expect(snap1.roomCode).toMatch(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/)

    const ws2 = await connectWs(wsUrl)
    const pWelcome2 = nextMsg(ws2, (m) => m.type === 'welcome')
    ws2.send(JSON.stringify({ type: 'join_room', roomCode: `E21-${snap1.roomCode}`, nickname: 'Guest' }))
    const w2 = await pWelcome2
    const guestToken = w2.sessionToken as string
    expect((w2.snapshot as { seats: unknown[] }).seats).toHaveLength(2)

    const healthActive = await fetch(`${baseUrl}/health`)
    expect(await healthActive.json()).toMatchObject({ ok: true, rooms: 1, clients: 2 })

    // Reconnect guest using saved sessionToken
    ws2.close()
    await new Promise((r) => setTimeout(r, 40))
    const ws2Re = await connectWs(wsUrl)
    const pRe = nextMsg(ws2Re, (m) => m.type === 'welcome')
    ws2Re.send(
      JSON.stringify({
        type: 'join_room',
        roomCode: snap1.roomCode,
        nickname: 'Guest',
        sessionToken: guestToken
      })
    )
    const w2Re = await pRe
    expect(w2Re.seatId).toBe(w2.seatId)

    ws1.close()
    ws2Re.close()
  })

  it('handles ping, invalid payloads, unknown rooms, out-of-room actions, and /health 404', async () => {
    const srv = await createMultiplayerServer({ port: 0, maxRooms: 5 })
    closeServer = srv.close
    const baseUrl = `http://127.0.0.1:${srv.port}`
    const wsUrl = `ws://127.0.0.1:${srv.port}/`

    const notFound = await fetch(`${baseUrl}/unknown`)
    expect(notFound.status).toBe(404)

    const ws = await connectWs(wsUrl)
    const buf = createBufferedClient(ws)

    ws.send(JSON.stringify({ type: 'ping', clientTime: 12345 }))
    const pong = await buf.waitFor((m) => m.type === 'pong')
    expect(pong).toMatchObject({ type: 'pong', clientTime: 12345 })

    ws.send('{not-valid-json')
    const malformedErr = await buf.waitFor((m) => m.type === 'error')
    expect(malformedErr).toMatchObject({ type: 'error', code: 'INVALID_PAYLOAD' })

    ws.send(JSON.stringify({ type: 'add_chip', amount: 25 }))
    const notInRoomErr = await buf.waitFor((m) => m.type === 'error')
    expect(notInRoomErr).toMatchObject({ type: 'error', code: 'NOT_IN_ROOM' })

    ws.send(JSON.stringify({ type: 'join_room', roomCode: 'ZZZZZZ', nickname: 'Alice' }))
    const missingRoomErr = await buf.waitFor((m) => m.type === 'error')
    expect(missingRoomErr).toMatchObject({ type: 'error', code: 'ROOM_NOT_FOUND' })

    // Oversized payload > 4096 bytes should close connection via maxPayload
    const closePromise = new Promise<number>((resolve) => {
      ws.once('close', (code) => resolve(code))
    })
    ws.send(JSON.stringify({ type: 'send_chat', text: 'x'.repeat(5000) }))
    const closeCode = await closePromise
    expect(closeCode).toBe(1009)
  })

  it('enforces MAX_ROOMS limit and cleans up rooms when last player leaves', async () => {
    const srv = await createMultiplayerServer({ port: 0, maxRooms: 2 })
    closeServer = srv.close
    const baseUrl = `http://127.0.0.1:${srv.port}`
    const wsUrl = `ws://127.0.0.1:${srv.port}/ws`

    const ws1 = await connectWs(wsUrl)
    const ws2 = await connectWs(wsUrl)
    const ws3 = await connectWs(wsUrl)
    const b1 = createBufferedClient(ws1)
    const b2 = createBufferedClient(ws2)
    const b3 = createBufferedClient(ws3)

    ws1.send(
      JSON.stringify({
        type: 'create_room',
        nickname: 'Host1',
        loungeId: 'lounge',
        startingBankroll: 1000,
        maxSeats: 2,
        fillWithAi: false
      })
    )
    await b1.waitFor((m) => m.type === 'welcome')

    ws2.send(
      JSON.stringify({
        type: 'create_room',
        nickname: 'Host2',
        loungeId: 'lounge',
        startingBankroll: 1000,
        maxSeats: 2,
        fillWithAi: false
      })
    )
    await b2.waitFor((m) => m.type === 'welcome')

    ws3.send(
      JSON.stringify({
        type: 'create_room',
        nickname: 'Host3',
        loungeId: 'lounge',
        startingBankroll: 1000,
        maxSeats: 2,
        fillWithAi: false
      })
    )
    const fullErr = await b3.waitFor((m) => m.type === 'error')
    expect(fullErr).toMatchObject({ type: 'error', code: 'SERVER_FULL' })

    // Host1 leaves room -> room is removed -> Host3 can now create a room
    ws1.send(JSON.stringify({ type: 'leave_room' }))
    await new Promise((r) => setTimeout(r, 30))

    ws3.send(
      JSON.stringify({
        type: 'create_room',
        nickname: 'Host3',
        loungeId: 'lounge',
        startingBankroll: 1000,
        maxSeats: 2,
        fillWithAi: false
      })
    )
    const w3 = await b3.waitFor((m) => m.type === 'welcome')
    expect(w3.type).toBe('welcome')

    const health = await fetch(`${baseUrl}/health`)
    expect(await health.json()).toMatchObject({ ok: true, rooms: 2 })

    ws1.close()
    ws2.close()
    ws3.close()
  })

  it('runs a multiplayer betting -> dealing -> action/disconnect -> settlement flow over WS', async () => {
    const srv = await createMultiplayerServer({ port: 0, maxRooms: 5 })
    closeServer = srv.close
    const wsUrl = `ws://127.0.0.1:${srv.port}/ws`

    const ws1 = await connectWs(wsUrl)
    const ws2 = await connectWs(wsUrl)
    const b1 = createBufferedClient(ws1)
    const b2 = createBufferedClient(ws2)

    ws1.send(
      JSON.stringify({
        type: 'create_room',
        nickname: 'Host',
        loungeId: 'lounge',
        startingBankroll: 1000,
        maxSeats: 2,
        fillWithAi: false
      })
    )
    const w1 = (await b1.waitFor((m) => m.type === 'welcome')) as Extract<
      ServerMessage,
      { type: 'welcome' }
    >
    const roomCode = w1.snapshot.roomCode

    ws2.send(JSON.stringify({ type: 'join_room', roomCode, nickname: 'Guest' }))
    const w2 = (await b2.waitFor((m) => m.type === 'welcome')) as Extract<
      ServerMessage,
      { type: 'welcome' }
    >
    await b1.waitFor((m) => m.type === 'room_state' && m.snapshot.seats.length === 2)

    // Chat and emote broadcast
    ws1.send(JSON.stringify({ type: 'send_chat', text: 'Good luck!' }))
    const chatState = (await b2.waitFor(
      (m) => m.type === 'room_state' && m.snapshot.chat.length === 1
    )) as Extract<ServerMessage, { type: 'room_state' }>
    expect(chatState.snapshot.chat[0].text).toBe('Good luck!')

    ws2.send(JSON.stringify({ type: 'send_emote', emote: 'fire' }))
    const emoteMsg = (await b1.waitFor(
      (m) => m.type === 'room_state' && (m.events ?? []).some((e) => e.kind === 'emote')
    )) as Extract<ServerMessage, { type: 'room_state' }>
    expect(emoteMsg.events?.[0]).toMatchObject({ kind: 'emote', seatId: w2.seatId, emote: 'fire' })

    // Stage bets and ready up
    ws1.send(JSON.stringify({ type: 'add_chip', amount: 25 }))
    ws2.send(JSON.stringify({ type: 'add_chip', amount: 50 }))
    await b1.waitFor(
      (m) =>
        m.type === 'room_state' &&
        m.snapshot.seats.every((s) => s.stagedBet >= 25)
    )

    ws1.send(JSON.stringify({ type: 'set_ready', ready: true }))
    ws2.send(JSON.stringify({ type: 'set_ready', ready: true }))

    let currentSnap: PublicRoomSnapshot = (
      (await b1.waitFor(
        (m) => m.type === 'room_state' && m.snapshot.phase !== 'betting'
      )) as Extract<ServerMessage, { type: 'room_state' }>
    ).snapshot

    // Handle optional insurance phase if dealer upcard is Ace
    if (currentSnap.phase === 'insurance') {
      const activeSeats = currentSnap.seats.filter((s) => s.status === 'active' && !s.insuranceDecided)
      for (const s of activeSeats) {
        const socket = s.seatId === w1.seatId ? ws1 : ws2
        socket.send(JSON.stringify({ type: 'insurance_decision', take: false }))
      }
      currentSnap = (
        (await b1.waitFor(
          (m) => m.type === 'room_state' && m.snapshot.phase !== 'insurance'
        )) as Extract<ServerMessage, { type: 'room_state' }>
      ).snapshot
    }

    // While in player-turns, verify hole card is masked and finish turns (including disconnect auto-stand)
    if (currentSnap.phase === 'player-turns') {
      expect(currentSnap.dealerCards).toHaveLength(2)
      expect(currentSnap.dealerCards[1]).toEqual({
        id: currentSnap.dealerCards[1].id,
        faceUp: false
      })

      if (currentSnap.activeTurnSeatId === w1.seatId) {
        // Out-of-turn action by Guest must fail with NOT_YOUR_TURN
        ws2.send(JSON.stringify({ type: 'player_action', action: 'stand' }))
        const turnErr = await b2.waitFor((m) => m.type === 'error')
        expect(turnErr).toMatchObject({ type: 'error', code: 'NOT_YOUR_TURN' })

        ws1.send(JSON.stringify({ type: 'player_action', action: 'stand' }))
        const nextSnapMsg = (await b1.waitFor(
          (m) =>
            m.type === 'room_state' &&
            (m.snapshot.phase !== 'player-turns' || m.snapshot.activeTurnSeatId !== w1.seatId)
        )) as Extract<ServerMessage, { type: 'room_state' }>
        currentSnap = nextSnapMsg.snapshot
      }

      if (currentSnap.phase === 'player-turns' && currentSnap.activeTurnSeatId === w2.seatId) {
        // Disconnect Guest mid-turn -> auto-stands Guest immediately
        ws2.close()
      } else {
        ws2.close()
      }
    } else {
      ws2.close()
    }

    // If still Host's turn after Guest acted/disconnected, stand Host
    if (currentSnap.phase === 'player-turns' && currentSnap.activeTurnSeatId === w1.seatId) {
      ws1.send(JSON.stringify({ type: 'player_action', action: 'stand' }))
    }

    // Dealer turn runs via server timer ticks (~550ms steps) until round-over
    const settledMsg = (await b1.waitFor(
      (m) => m.type === 'room_state' && m.snapshot.phase === 'round-over',
      8000
    )) as Extract<ServerMessage, { type: 'room_state' }>

    expect(settledMsg.snapshot.phase).toBe('round-over')
    expect(settledMsg.snapshot.dealerCards.every((c) => c.faceUp && c.rank && c.suit)).toBe(true)

    ws1.close()
  })
})

describe('RoomManager deterministic timers and lifecycle', () => {
  it('progresses host migration (15s), disconnect grace removal (30s), betting deadline (15s), and 30m idle GC', () => {
    const manager = new RoomManager({ maxRooms: 5 })
    const host = createMockRoomClient()
    const guest = createMockRoomClient()
    let now = 1_000_000

    manager.handleMessage(
      host.client,
      {
        type: 'create_room',
        nickname: 'Host',
        loungeId: 'lounge',
        startingBankroll: 1000,
        maxSeats: 2,
        fillWithAi: false
      },
      now
    )
    const hostWelcome = host.sent[0] as Extract<ServerMessage, { type: 'welcome' }>
    const roomCode = hostWelcome.snapshot.roomCode
    expect(roomCode).toMatch(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/)
    expect(manager.getRoomCount()).toBe(1)

    manager.handleMessage(
      guest.client,
      {
        type: 'join_room',
        roomCode,
        nickname: 'Guest'
      },
      now
    )
    const guestWelcome = guest.sent[0] as Extract<ServerMessage, { type: 'welcome' }>

    // Host disconnects -> 15s later host migrates to Guest -> 30s later Host seat is pruned
    manager.handleDisconnect(host.client, now + 100)
    manager.tick(now + 100 + MP_TIMERS.hostGraceMs - 1)
    let room = manager.getRoomSnapshot(roomCode, now + 100 + MP_TIMERS.hostGraceMs - 1)!
    expect(room.hostSeatId).toBe(hostWelcome.seatId)

    manager.tick(now + 100 + MP_TIMERS.hostGraceMs)
    room = manager.getRoomSnapshot(roomCode, now + 100 + MP_TIMERS.hostGraceMs)!
    expect(room.hostSeatId).toBe(guestWelcome.seatId)

    manager.tick(now + 100 + MP_TIMERS.graceMs)
    room = manager.getRoomSnapshot(roomCode, now + 100 + MP_TIMERS.graceMs)!
    expect(room.seats).toHaveLength(1)
    expect(room.seats[0].seatId).toBe(guestWelcome.seatId)

    // Guest stages bet -> betting deadline fires after 15s
    const betAt = now + 100 + MP_TIMERS.graceMs + 500
    manager.handleMessage(guest.client, { type: 'add_chip', amount: 25 }, betAt)
    const beforeDeadline = manager.getRoomSnapshot(roomCode, betAt + MP_TIMERS.bettingMs - 1)!
    expect(beforeDeadline.phase).toBe('betting')
    expect(beforeDeadline.phaseDeadlineMs).toBe(betAt + MP_TIMERS.bettingMs)

    manager.tick(betAt + MP_TIMERS.bettingMs)
    const afterDeadline = manager.getRoomSnapshot(roomCode, betAt + MP_TIMERS.bettingMs)!
    expect(afterDeadline.phase).not.toBe('betting')

    // Idle GC after 30 minutes of inactivity removes room cleanly and notifies lingering clients
    const idleAt = afterDeadline.serverNowMs + ROOM_IDLE_GC_MS + 1000
    manager.tick(idleAt)
    expect(manager.getRoomCount()).toBe(0)
    expect(guest.isClosed()).toBe(true)
    expect(guest.sent.some((m) => m.type === 'error' && m.code === 'SESSION_EXPIRED')).toBe(true)
  })
})
