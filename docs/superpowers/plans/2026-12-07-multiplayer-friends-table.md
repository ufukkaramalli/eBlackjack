# Online Multiplayer Friends Table Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build drop-in, room-code online Blackjack tables (`E21-XXXXXX`) for 2–5 friends powered by an authoritative Dockerized Node.js WebSocket server sharing the existing `src/shared/engine/` rules, without altering solo offline play.

**Architecture:** All shared wire types and validators live in `src/shared/multiplayer/protocol.ts`, and pure authoritative table state transitions live in `src/shared/multiplayer/roomEngine.ts`, imported identically by both Vitest and the Node 22 `ws` server (`server/src/`). In the Electron renderer, a dedicated transport (`multiplayerClient.ts`) and Pinia store (`multiplayerStore.ts`) stay isolated from solo `gameStore.ts`, rendering `MultiplayerTable.vue` alongside reusable felt components (`HandArea`, `ChipTray`, `ActionBar`, `DealerShoe`).

**Tech Stack:** TypeScript 5, Node 22 + `ws`, Docker / Compose, Electron, Vue 3, Pinia, Tailwind CSS, Vitest.

**Spec:** [`docs/superpowers/specs/2026-12-07-multiplayer-friends-table-design.md`](../specs/2026-12-07-multiplayer-friends-table-design.md)

## Global Constraints

- Electron CSP in `src/renderer/index.html` allows `connect-src 'self' ws: wss:;` and preserves `img-src 'self' data:;`; zero external `http://` or `https://` URLs or legacy `#17243b` / `#16233a` hexes may appear in `.vue` or `.css` (`cardAssets.test.ts`).
- Offline solo mode (`gameStore.ts`, `LoungeLobby` solo rooms, `blackjack-state.json` `bankroll` and `stats`) must never require network access or be mutated by online friend rooms; legacy `blackjack-state.json` files without multiplayer fields must sanitize cleanly.
- Server snapshots (`PublicRoomSnapshot`) must never serialize unrevealed `shoe` cards or dealer face-down hole card `rank`/`suit` before `dealer-turn` or natural reveal.
- Multiplayer rules follow `src/shared/engine/` (`lounges`, `deck`, `hand`, `sideBets`, `tablemates`) with `MAX_MP_SPLIT_HANDS = 2` and online rooms strictly unassisted (no Strategy Coach or Hi-Lo HUD).
- All 4 locales (`tr`, `en`, `de`, `la`) in `src/shared/i18n/` must keep exact key and placeholder parity (`i18n.test.ts`).
- `SettingsModal.vue` must keep `modal-panel max-h-[calc(100vh-2rem)] ... overflow-y-auto` (`releaseWorkflow.test.ts`).
- Server runtime runs as non-root `node` on `node:22-alpine` with `MAX_PAYLOAD_BYTES = 4096`, configurable `PORT` (default `3121`) and `MAX_ROOMS` (default `50`).

## Review Focus

1. **Dealer Hole Card & Shoe Stripping:** Serializing `PublicRoomSnapshot` while a hand is in `dealing`, `insurance`, or `player-turns` must strip `rank` and `suit` from any card with `faceUp === false` and exclude `shoe` arrays completely (covered in Task 2 tests).
2. **Malformed / Spoofed Client Payloads:** Parsing invalid JSON, oversized frames (`> 4096` bytes), invalid room codes, `player_action` from a non-active seat, or bets below `minBet` / above `bankroll` must reject gracefully with typed errors without throwing or mutating state (covered in Tasks 1 & 2 tests).
3. **Turn & Mid-Hand Disconnect Resilience:** Disconnecting on your active turn must immediately auto-stand so the room never stalls; remaining disconnected past the `30s` grace deadline mid-hand must preserve settlement until `round-over` and vacate the seat before the next `betting` round (covered in Task 2 & 3 tests).
4. **Empty Betting Countdown Expiration:** If the `15s` betting timer expires after bets were canceled or remain below `lounge.minBet` (0 valid wagers, 0 AI), the room must reset `phaseDeadlineMs` to `null` and stay in `betting` instead of dealing an empty table (covered in Task 2 tests).
5. **Solo Bankroll/Stats Isolation & Rebuy Fairness:** Joining an online room, winning, busting, and triggering `rebuy` multiple times must update room `netProfit = bankroll - startingBankroll * (1 + rebuys)` without touching solo `gameStore.round.bankroll` or `stats`, and legacy persisted JSON must load with valid default multiplayer settings (covered in Tasks 4 & 5 tests).

---

## File Structure Map

- `src/shared/multiplayer/protocol.ts` — Shared types (`ClientMessage`, `ServerMessage`, `PublicRoomSnapshot`, `EmoteId`, `RoomPhase`, `MultiplayerErrorCode`), runtime payload parser `parseClientMessage`, and `normalizeRoomCode` / `isValidWsUrl` helpers.
- `src/shared/multiplayer/roomEngine.ts` — Pure authoritative table state machine (`RoomInternalState`, seat/rebuy/timer/turn/insurance/split/AI/dealer/settlement/host-migration transitions, plus `buildPublicSnapshot`).
- `tsconfig.server.json` — TypeScript compilation config targeting `dist/server/` for `server/src/**/*` and `src/shared/**/*`.
- `server/src/roomManager.ts` — Room registry (`MAX_ROOMS`), room code generator (`E21-XXXXXX`), per-room timer scheduler, WebSocket connection mapping, rate limiting, and 30m idle GC.
- `server/src/index.ts` — HTTP (`/health`) + `ws` WebSocket entrypoint reading `PORT` / `MAX_ROOMS` with graceful `SIGTERM`/`SIGINT` shutdown.
- `Dockerfile`, `docker-compose.yml`, `.dockerignore` — Multi-stage production container packaging `dist/server` on `node:22-alpine`.
- `src/renderer/index.html`, `src/shared/types.ts`, `src/main/storage.ts` — CSP `connect-src` update and backward-compatible `multiplayerNickname` / `multiplayerServerUrl` settings.
- `src/shared/i18n/{tr,en,de,la}.ts` — Complete 4-language multiplayer UI dictionary entries.
- `src/renderer/src/net/multiplayerClient.ts` — Browser/Electron WebSocket client with typed send helpers, reconnect handling, and ping measurement.
- `src/renderer/src/stores/multiplayerStore.ts` — Pinia store managing online room state, synchronized sound cues (`soundManager`), floating emotes, chat drawer unread state, and countdowns.
- `src/renderer/src/components/MultiplayerEntryModal.vue`, `LoungeLobby.vue`, `SettingsModal.vue` — Online entry trigger, Create/Join modal, and Server URL setting.
- `src/renderer/src/components/FriendSeatCard.vue`, `EmoteBar.vue`, `RoomChatDrawer.vue`, `ScoreboardPopover.vue`, `MultiplayerTable.vue`, `App.vue` — Live multiplayer table UI integration.

---

### Task 1: Shared Wire Protocol & Runtime Validators

**Files:**
- Create: `src/shared/multiplayer/protocol.ts`
- Test: `src/shared/multiplayer/protocol.test.ts`

**Interfaces:**
- Consumes: `Card`, `HandOutcome`, `LoungeId`, `Rank`, `SideBetResult`, `SideBetType`, `Suit`, `AiSeatState` from `../types`.
- Produces: `EMOTE_IDS`, `MAX_MP_PAYLOAD_BYTES` (`4096`), `MAX_CHAT_LENGTH` (`140`), `EmoteId`, `MpRoomPhase`, `PublicCard`, `PublicPlayerHand`, `PublicPlayerSeat`, `ChatMessage`, `RoomEvent`, `ScoreboardEntry`, `PublicRoomSnapshot`, `MultiplayerErrorCode`, `ClientMessage`, `ServerMessage`, `normalizeRoomCode(raw: string): string`, `sanitizeNickname(raw: string): string | null`, `isValidWsUrl(url: string): boolean`, `parseClientMessage(raw: string): { ok: true; msg: ClientMessage } | { ok: false; code: MultiplayerErrorCode; message: string }`.

- [ ] **Step 1: Write the failing test**

```ts
// src/shared/multiplayer/protocol.test.ts
import { describe, expect, it } from 'vitest'
import {
  MAX_MP_PAYLOAD_BYTES,
  isValidWsUrl,
  normalizeRoomCode,
  parseClientMessage,
  sanitizeNickname
} from './protocol'

describe('multiplayer wire protocol and validators', () => {
  it('normalizes room codes ignoring case, hyphens, and spaces and strips ambiguous formatting', () => {
    expect(normalizeRoomCode(' e21-7k4a ')).toBe('7K4A')
    expect(normalizeRoomCode('E21-AB9C2D')).toBe('AB9C2D')
    expect(normalizeRoomCode('ab-3c-9x')).toBe('AB3C9X')
  })

  it('validates nicknames and WebSocket URLs strictly', () => {
    expect(sanitizeNickname('   ')).toBeNull()
    expect(sanitizeNickname('  Alice  ')).toBe('Alice')
    expect(sanitizeNickname('A'.repeat(25))).toBe('A'.repeat(18))

    expect(isValidWsUrl('ws://localhost:3121')).toBe(true)
    expect(isValidWsUrl('wss://bj.example.com/ws')).toBe(true)
    expect(isValidWsUrl('http://localhost:3121')).toBe(false)
    expect(isValidWsUrl('javascript:alert(1)')).toBe(false)
  })

  it('parses valid ClientMessage frames and rejects oversized or malformed payloads', () => {
    const valid = parseClientMessage(
      JSON.stringify({
        type: 'create_room',
        nickname: 'Host',
        loungeId: 'monte-carlo',
        startingBankroll: 1000,
        maxSeats: 4,
        fillWithAi: true
      })
    )
    expect(valid).toEqual({
      ok: true,
      msg: {
        type: 'create_room',
        nickname: 'Host',
        loungeId: 'monte-carlo',
        startingBankroll: 1000,
        maxSeats: 4,
        fillWithAi: true
      }
    })

    const invalidJson = parseClientMessage('{broken')
    expect(invalidJson.ok).toBe(false)

    const huge = parseClientMessage('x'.repeat(MAX_MP_PAYLOAD_BYTES + 1))
    expect(huge).toMatchObject({ ok: false, code: 'PAYLOAD_TOO_LARGE' })

    const blankChat = parseClientMessage(JSON.stringify({ type: 'send_chat', text: '   ' }))
    expect(blankChat).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/shared/multiplayer/protocol.test.ts`
Expected: FAIL with module `./protocol` not found.

- [ ] **Step 3: Implement `src/shared/multiplayer/protocol.ts`**

Define all shared protocol types cleanly:
- `EMOTE_IDS = ['clap', 'fire', 'shock', 'drink', 'skull', 'card'] as const`
- `MpRoomPhase = 'betting' | 'dealing' | 'insurance' | 'player-turns' | 'ai-turns' | 'dealer-turn' | 'round-over'`
- `PublicCard`: `{ id: string; faceUp: boolean; rank?: Rank; suit?: Suit }`
- `PublicPlayerHand`: `{ id: string; cards: PublicCard[]; bet: number; isSplit: boolean; isDoubled: boolean; isStood: boolean; isSplitAces: boolean; outcome: HandOutcome; payout: number }`
- `PublicPlayerSeat`: `{ seatId: string; seatIndex: number; nickname: string; connected: boolean; bankroll: number; rebuys: number; netProfit: number; stagedBet: number; stagedSideBets: { perfectPairs: number; twentyOnePlusThree: number }; sideBetResults: SideBetResult[]; hands: PublicPlayerHand[]; insuranceBet: number; insuranceOutcome: 'none' | 'won' | 'lost'; insuranceDecided: boolean; ready: boolean; status: 'active' | 'spectating' }`
- `RoomEvent`: `{ id: string; kind: 'sound' | 'emote'; seatId?: string; sound?: 'card' | 'chip' | 'knock' | 'flip' | 'shuffle' | 'blackjack'; emote?: EmoteId }`
- `PublicRoomSnapshot` containing `roomCode`, `hostSeatId`, `loungeId`, `startingBankroll`, `maxSeats`, `fillWithAi`, `phase`, `phaseDeadlineMs`, `serverNowMs`, `shoeRemaining`, `shoeSize`, `reshuffledThisRound`, `activeTurnSeatId`, `activeHandIndex`, `dealerCards`, `seats`, `aiSeats`, `chat` (`last 40`), `scoreboard`.
- Implement `normalizeRoomCode` (trim, uppercase, strip leading `E21-` if prefixed, strip spaces/hyphens), `sanitizeNickname`, `isValidWsUrl`, and `parseClientMessage` validating payload byte length `<= MAX_MP_PAYLOAD_BYTES`, JSON syntax, discriminated `type`, enum membership (`loungeId`, `startingBankroll` in `[500, 1000, 2500, 5000]`, `maxSeats` int `2..5`, `emote`, `action`), finite integer chip/bet amounts, and trimmed non-empty chat `<= 140` chars.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/shared/multiplayer/protocol.test.ts`
Expected: PASS (3/3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/shared/multiplayer/protocol.ts src/shared/multiplayer/protocol.test.ts
git commit -m "feat(multiplayer): add typed WebSocket wire protocol and runtime validators"
```

---

### Task 2: Authoritative Multiplayer Room Engine

**Files:**
- Create: `src/shared/multiplayer/roomEngine.ts`
- Test: `src/shared/multiplayer/roomEngine.test.ts`

**Interfaces:**
- Consumes: `protocol.ts`, `createShoe`, `drawFromShoe`, `getCutCardThreshold` (`../engine/deck`), `evaluateHand` (`../engine/hand`), `settleSideBets` (`../engine/sideBets`), `getLoungeDefinition` (`../engine/lounges`), `createIdleAiSeats`, `decideAiAction`, `settleAiSeat` (`../engine/tablemates`).
- Produces: `MAX_MP_SPLIT_HANDS` (`2`), `MP_TIMERS` (`bettingMs: 15_000`, `insuranceMs: 10_000`, `turnMs: 25_000`, `roundOverMs: 4_500`, `graceMs: 30_000`, `hostGraceMs: 15_000`), `RoomInternalState`, `EngineResult<T = RoomInternalState>`, `createRoomState(...)`, `joinRoom(...)`, `leaveRoom(...)`, `handleDisconnect(...)`, `stageBetAction(...)`, `toggleSideBet(...)`, `setReady(...)`, `applyRebuy(...)`, `submitInsuranceDecision(...)`, `applyPlayerAction(...)`, `stepAiOrDealer(...)`, `tickRoomTimers(state, nowMs, rng?)`, `appendEmote(...)`, `appendChat(...)`, `buildPublicSnapshot(state, nowMs)`.

- [ ] **Step 1: Write the failing tests covering rules, hidden-card stripping, timers, disconnects, and rebuy**

```ts
// src/shared/multiplayer/roomEngine.test.ts
import { describe, expect, it } from 'vitest'
import type { Card } from '../types'
import {
  applyPlayerAction,
  applyRebuy,
  buildPublicSnapshot,
  createRoomState,
  handleDisconnect,
  joinRoom,
  setReady,
  stageBetAction,
  submitInsuranceDecision,
  tickRoomTimers
} from './roomEngine'

const c = (id: string, rank: Card['rank'], suit: Card['suit'] = 'spades', faceUp = true): Card => ({
  id,
  rank,
  suit,
  faceUp
})

describe('multiplayer roomEngine', () => {
  it('strips shoe and dealer hidden hole card identity from PublicRoomSnapshot until reveal', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'monte-carlo',
      startingBankroll: 1000,
      maxSeats: 4,
      fillWithAi: false,
      nowMs: 1000
    })
    room.shoe = [
      c('p1', '10'),
      c('d1', '9'),
      c('p2', '8'),
      c('d2', 'K'), // hidden hole card
      ...Array.from({ length: 100 }, (_, i) => c(`pad-${i}`, '5'))
    ]
    const hostId = room.seats[0].seatId
    let next = stageBetAction(room, hostId, { type: 'set', amount: 100 }, 1100).state
    next = setReady(next, hostId, true, 1200).state

    expect(next.phase).toBe('player-turns')
    const snap = buildPublicSnapshot(next, 1250)
    const json = JSON.stringify(snap)
    expect((snap as unknown as Record<string, unknown>).shoe).toBeUndefined()
    expect(snap.dealerCards[1]).toEqual({ id: 'd2', faceUp: false })
    expect(json).not.toContain('"d2","faceUp":false,"rank"')
  })

  it('rejects out-of-turn or spoofed seat actions and enforces 2-hand split cap', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 3,
      fillWithAi: false,
      nowMs: 1000
    })
    const joined = joinRoom(room, { nickname: 'Guest', nowMs: 1050 })
    expect(joined.ok).toBe(true)
    if (!joined.ok) return

    let r = joined.state
    const s0 = r.seats[0].seatId
    const s1 = r.seats[1].seatId
    r.shoe = [
      c('s0a', '8'),
      c('d1', '6'),
      c('s1a', '10'),
      c('s0b', '8', 'hearts'),
      c('d2', '10'),
      c('s1b', '9'),
      c('sp1', '8', 'diamonds'), // s0 splits and gets another 8 -> cannot split 3rd time!
      c('sp2', '3'),
      ...Array.from({ length: 100 }, (_, i) => c(`f-${i}`, '7'))
    ]
    r = stageBetAction(r, s0, { type: 'set', amount: 100 }, 1100).state
    r = stageBetAction(r, s1, { type: 'set', amount: 100 }, 1150).state
    r = setReady(r, s0, true, 1200).state
    r = setReady(r, s1, true, 1250).state

    // Out-of-turn guest action rejected
    const badTurn = applyPlayerAction(r, s1, 'hit', 1300)
    expect(badTurn.ok).toBe(false)

    // Host splits once (2 hands allowed), second split rejected
    const split1 = applyPlayerAction(r, s0, 'split', 1350)
    expect(split1.ok).toBe(true)
    expect(split1.state.seats[0].hands).toHaveLength(2)

    const split2 = applyPlayerAction(split1.state, s0, 'split', 1400)
    expect(split2.ok).toBe(false)
  })

  it('auto-stands disconnected active seat and resets empty betting countdown cleanly', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'monte-carlo', // minBet = 25
      startingBankroll: 1000,
      maxSeats: 2,
      fillWithAi: false,
      nowMs: 1000
    })
    const hostId = room.seats[0].seatId

    // Stage bet, then clear -> betting deadline resets or if below minBet expires cleanly without dealing
    let r = stageBetAction(room, hostId, { type: 'set', amount: 50 }, 1100).state
    expect(r.phaseDeadlineMs).toBe(16100)
    r = stageBetAction(r, hostId, { type: 'set', amount: 0 }, 1200).state
    r = tickRoomTimers(r, 17000).state
    expect(r.phase).toBe('betting')
    expect(r.phaseDeadlineMs).toBeNull()

    // Deal active hand then disconnect host -> immediate auto-stand advances to dealer turn
    r.shoe = [
      c('p1', '9'),
      c('d1', '7'),
      c('p2', '8'),
      c('d2', '10'),
      ...Array.from({ length: 100 }, (_, i) => c(`pad-${i}`, '5'))
    ]
    r = stageBetAction(r, hostId, { type: 'set', amount: 100 }, 18000).state
    r = setReady(r, hostId, true, 18100).state
    expect(r.phase).toBe('player-turns')

    r = handleDisconnect(r, hostId, 18200).state
    expect(r.phase).not.toBe('player-turns')
  })

  it('tracks rebuy netProfit accurately and settles insurance before player turns', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge',
      startingBankroll: 500,
      maxSeats: 2,
      fillWithAi: false,
      nowMs: 1000
    })
    const hostId = room.seats[0].seatId
    room.seats[0].bankroll = 0
    const rebought = applyRebuy(room, hostId, 1100)
    expect(rebought.ok).toBe(true)
    expect(rebought.state.seats[0].bankroll).toBe(500)
    expect(rebought.state.seats[0].rebuys).toBe(1)
    expect(buildPublicSnapshot(rebought.state, 1100).scoreboard[0].netProfit).toBe(-500)

    const r = rebought.state
    r.shoe = [
      c('p1', '10'),
      c('d1', 'A'),
      c('p2', '9'),
      c('d2', '9'),
      ...Array.from({ length: 100 }, (_, i) => c(`pad-${i}`, '6'))
    ]
    let d = stageBetAction(r, hostId, { type: 'set', amount: 100 }, 1200).state
    d = setReady(d, hostId, true, 1300).state
    expect(d.phase).toBe('insurance')

    d = submitInsuranceDecision(d, hostId, false, 1400).state
    expect(d.phase).toBe('player-turns')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/shared/multiplayer/roomEngine.test.ts`
Expected: FAIL with module `./roomEngine` not found.

- [ ] **Step 3: Implement `src/shared/multiplayer/roomEngine.ts`**

Implement pure state transitions with deterministic `(nowMs, rng?)` inputs matching Spec Section 5:
- Seat ordering `[0..maxSeats-1]`, up to `Math.min(2, openSlots)` AI companions when `fillWithAi` is `true` (automatically trimmed on next `betting` reset as humans join).
- `dealing` deals synchronously to internal `RoomInternalState` (computing side bets immediately) and queues sound events (`shuffle`, `card`, `blackjack`), then enters `insurance` (`10s` deadline) if dealer upcard is `A`, or settles immediately if dealer has Blackjack under a `10`-value upcard (`flip` + `round-over`), or opens `player-turns` (`25s` turn timer, skipping already-`blackjack` seats via auto-stand -> `ai-turns` -> `dealer-turn` -> `round-over`).
- AI & Dealer turn progression (`stepAiOrDealer`) runs one clean server-timed step per call (or completes via `tickRoomTimers` when `nextStepAtMs <= nowMs`), settling via `evaluateHand` (`3:2` BJ, `1:1` win, push, `H17`/`S17` from `getLoungeDefinition(loungeId).defaultDealerHitsSoft17`), incrementing `netProfit = bankroll - startingBankroll * (1 + rebuys)`, and entering `round-over` (`4.5s` deadline).
- Disconnect grace (`30s`), deferred mid-hand seat removal until `round-over`, `15s` host disconnect migration + immediate host migration on `leaveRoom`, and `appendEmote`/`appendChat` with per-seat rate limit timestamps.
- `buildPublicSnapshot` strictly removes `shoe` and hides `rank`/`suit` when `card.faceUp === false`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/shared/multiplayer/roomEngine.test.ts`
Expected: PASS (all tests including hidden-card stripping, turn validation, 2-hand split cap, empty-bet reset, disconnect auto-stand, rebuy net profit, and insurance).

- [ ] **Step 5: Commit**

```bash
git add src/shared/multiplayer/roomEngine.ts src/shared/multiplayer/roomEngine.test.ts
git commit -m "feat(multiplayer): implement authoritative roomEngine with timers, split cap, and hole-card masking"
```

---

### Task 3: Dockerized WebSocket Server & Integration Tests

**Files:**
- Modify: `package.json:12-55`
- Modify: `vitest.config.ts:1-15`
- Create: `tsconfig.server.json`
- Create: `server/src/roomManager.ts`
- Create: `server/src/index.ts`
- Create: `server/src/roomManager.test.ts`
- Create: `Dockerfile`
- Create: `docker-compose.yml`
- Create: `.dockerignore`

**Interfaces:**
- Consumes: `protocol.ts` and `roomEngine.ts` (`@shared/multiplayer/*`).
- Produces: HTTP healthcheck `GET /health` -> `200 { ok: true, rooms, clients }`, WebSocket server accepting `ClientMessage` and broadcasting `ServerMessage` (`welcome`, `room_state`, `pong`, `error`), `createMultiplayerServer(options?: { port?: number; maxRooms?: number })` for integration tests.

- [ ] **Step 1: Install `ws` and `@types/ws` and update `vitest.config.ts` / `tsconfig.server.json`**

Add `"ws": "^8.18.0"` to `package.json` `dependencies` and `"@types/ws": "^8.18.1"` to `devDependencies`, plus `"build:server": "tsc -p tsconfig.server.json"` and `"start:server": "node dist/server/server/src/index.js"` scripts. Update `vitest.config.ts` `include` to `['src/**/*.test.ts', 'server/**/*.test.ts']`. Create `tsconfig.server.json` compiling `server/src/**/*` and `src/shared/**/*` cleanly to `dist/server/` (using relative paths or `tsc-alias`-free relative imports inside `server/` + `@shared` path mapping? Note: standard `tsc` does NOT rewrite `@shared/` imports in emitted JS unless resolved! **Important decision:** Inside `server/src/`, import shared modules via relative paths `../../src/shared/...` so `dist/server/` runs with plain `node` and zero path-alias runtime dependency!).

- [ ] **Step 2: Write the failing server integration test**

```ts
// server/src/roomManager.test.ts
import { afterEach, describe, expect, it } from 'vitest'
import WebSocket from 'ws'
import { createMultiplayerServer } from './index'

function connectWs(url: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    ws.once('open', () => resolve(ws))
    ws.once('error', reject)
  })
}

function nextMsg(ws: WebSocket, predicate?: (m: Record<string, unknown>) => boolean): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    const onMsg = (raw: WebSocket.RawData) => {
      const parsed = JSON.parse(raw.toString()) as Record<string, unknown>
      if (!predicate || predicate(parsed)) {
        ws.off('message', onMsg)
        resolve(parsed)
      }
    }
    ws.on('message', onMsg)
  })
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

    const ws2 = await connectWs(wsUrl)
    const pWelcome2 = nextMsg(ws2, (m) => m.type === 'welcome')
    ws2.send(JSON.stringify({ type: 'join_room', roomCode: `E21-${snap1.roomCode}`, nickname: 'Guest' }))
    const w2 = await pWelcome2
    const guestToken = w2.sessionToken as string
    expect((w2.snapshot as { seats: unknown[] }).seats).toHaveLength(2)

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
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run server/src/roomManager.test.ts`
Expected: FAIL with `./index` not found.

- [ ] **Step 4: Implement `server/src/roomManager.ts`, `server/src/index.ts`, `Dockerfile`, `docker-compose.yml`, `.dockerignore`**

- `roomManager.ts`: Uses `crypto.randomBytes` to generate unambiguous 6-char room codes (`23456789ABCDEFGHJKLMNPQRSTUVWXYZ`), manages `MAX_ROOMS`, tracks socket ↔ `(roomCode, seatId)`, ticks active phase timers (`betting` `15s`, `insurance` `10s`, `player-turns` `25s`, `ai-turns` / `dealer-turn` ~`500ms` beats, `round-over` `4.5s`, `30s` disconnect grace / `15s` host migration, `30m` room GC), broadcasts sanitized `PublicRoomSnapshot` per room, and cleans timers cleanly on shutdown.
- `index.ts`: Creates `http.Server` handling `GET /health` and upgrading `/ws` or `/` via `WebSocketServer({ noServer: true, maxPayload: MAX_MP_PAYLOAD_BYTES })`.
- `Dockerfile`: Multi-stage `node:22-alpine` build running as `USER node`, exposing `3121`, `HEALTHCHECK` calling Node fetch against `http://127.0.0.1:3121/health`.
- `docker-compose.yml`: Defines `eblackjack-server` mapping `${PORT:-3121}:3121` with `PORT` and `MAX_ROOMS` env vars.

- [ ] **Step 5: Run server integration tests & build server TypeScript**

Run: `npx vitest run server/src/roomManager.test.ts && npm run build:server`
Expected: PASS and clean JS emission in `dist/server/`.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json vitest.config.ts tsconfig.server.json server/ Dockerfile docker-compose.yml .dockerignore
git commit -m "feat(server): add Dockerized Node WebSocket room server and integration tests"
```

---

### Task 4: Electron CSP, Persisted Settings & 4-Language i18n

**Files:**
- Modify: `src/renderer/index.html:6-9`
- Modify: `src/shared/types.ts:122-139,215-230`
- Modify: `src/main/storage.ts:53-73`
- Modify: `src/shared/i18n/{tr,en,de,la}.ts`

**Interfaces:**
- Consumes: `isValidWsUrl` (`src/shared/multiplayer/protocol.ts`) or inline `ws://`/`wss://` check in `storage.ts`.
- Produces: `GameSettings.multiplayerNickname`, `GameSettings.multiplayerServerUrl`, CSP `connect-src 'self' ws: wss:;`, and `mp.*` translation keys across all 4 dictionaries (`tr`, `en`, `de`, `la`).

- [ ] **Step 1: Write/extend failing assertion in `src/main/storage.ts` / i18n checks**

Add a quick unit test in `src/shared/multiplayer/protocol.test.ts` (or a new `src/main/storage.test.ts`) verifying `createDefaultPersistedState().settings` includes `multiplayerNickname: ''` and `multiplayerServerUrl` starting with `ws://` or `wss://`.
Run: `npx vitest run`
Expected: FAIL because `multiplayerNickname` / `multiplayerServerUrl` do not exist on `GameSettings`.

- [ ] **Step 2: Update `src/renderer/index.html`, `src/shared/types.ts`, and `src/main/storage.ts`**

- In `src/renderer/index.html`, update CSP meta tag to:
  `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws: wss:;`
- In `src/shared/types.ts`, add `multiplayerNickname: string` (default `''`) and `multiplayerServerUrl: string` (default `'ws://localhost:3121'`) to `GameSettings` and `DEFAULT_SETTINGS`.
- In `src/main/storage.ts`, sanitize `settings.multiplayerNickname` (trim `<= 18` chars if string, else `''`) and `settings.multiplayerServerUrl` (if `isValidWsUrl(...)` use it, else fallback to `DEFAULT_SETTINGS.multiplayerServerUrl`).

- [ ] **Step 3: Add `mp.*` localization keys identically across `tr.ts`, `en.ts`, `de.ts`, `la.ts`**

Keys covering: Lobby button & badge (`mp.lobbyButton`, `mp.lobbyBadge`), Entry modal (`mp.modalTitle`, `mp.nicknameLabel`, `mp.nicknamePlaceholder`, `mp.tabCreate`, `mp.tabJoin`, `mp.roomCodeLabel`, `mp.roomCodePlaceholder`, `mp.startingBankrollLabel`, `mp.maxSeatsLabel`, `mp.fillWithAiLabel`, `mp.serverUrlLabel`, `mp.createBtn`, `mp.joinBtn`, `mp.connecting`, `mp.copyCode`, `mp.codeCopied`), Table & Controls (`mp.leaveRoom`, `mp.ready`, `mp.unready`, `mp.spectating`, `mp.rebuy`, `mp.rebuyNeeded`, `mp.scoreboardTitle`, `mp.netProfitCol`, `mp.rebuysCol`, `mp.hostCrown`, `mp.disconnectedTag`, `mp.waitingForBets`, `mp.yourTurn`, `mp.chatTitle`, `mp.chatPlaceholder`, `mp.sendChat`, `mp.noChat`, `mp.openChat`), Error codes (`mp.err.ROOM_NOT_FOUND`, `mp.err.ROOM_FULL`, `mp.err.INVALID_PAYLOAD`, `mp.err.CONNECTION_FAILED`, `mp.err.GENERIC`), Settings (`settings.multiplayerServerUrl`).

- [ ] **Step 4: Run tests and typecheck**

Run: `npx vitest run src/shared/i18n/i18n.test.ts src/shared/multiplayer/protocol.test.ts && npm run typecheck`
Expected: PASS (exact parity across all 4 locales and clean TypeScript).

- [ ] **Step 5: Commit**

```bash
git add src/renderer/index.html src/shared/types.ts src/main/storage.ts src/shared/i18n/ src/shared/multiplayer/protocol.test.ts
git commit -m "feat(multiplayer): allow WS CSP, persist server preferences, and add 4-locale i18n keys"
```

---

### Task 5: WebSocket Client Transport & `multiplayerStore`

**Files:**
- Create: `src/renderer/src/net/multiplayerClient.ts`
- Create: `src/renderer/src/stores/multiplayerStore.ts`
- Test: `src/renderer/src/stores/multiplayerStore.test.ts`

**Interfaces:**
- Consumes: `protocol.ts`, `useGameStore` (read-only settings `multiplayerNickname` / `multiplayerServerUrl` + `settings.locale` + `updateSettings`), `soundManager` (`@renderer/audio/sound`), `getLoungeDefinition` (`@shared/engine/lounges`).
- Produces: `MultiplayerClient` (`connect(url)`, `send(msg)`, `disconnect()`, event callbacks) and `useMultiplayerStore()` with `inRoom`, `connecting`, `errorMessage`, `snapshot`, `localSeat`, `activeEmotesBySeat`, `unreadChatCount`, `pingMs`, `timeLeftSec`, `canBet`, `canAct`, `createRoom(...)`, `joinRoom(...)`, `leaveRoom()`, `addChip(val)`, `clearBet()`, `rebet()`, `doubleBet()`, `allIn()`, `toggleReady()`, `toggleSideBet(type, action)`, `chooseInsurance(take)`, `hit()`, `stand()`, `doubleDown()`, `split()`, `rebuy()`, `sendEmote(emote)`, `sendChat(text)`.

- [ ] **Step 1: Write the failing store test**

```ts
// src/renderer/src/stores/multiplayerStore.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { soundManager } from '@renderer/audio/sound'
import { useGameStore } from './gameStore'
import { useMultiplayerStore } from './multiplayerStore'

describe('multiplayerStore state isolation and live events', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.stubGlobal('window', {})
  })

  it('keeps solo gameStore bankroll and stats completely isolated on room updates and rebuy', async () => {
    const game = useGameStore()
    await game.init()
    const soloBankrollBefore = game.round.bankroll

    const mp = useMultiplayerStore()
    mp.applyServerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-1',
      serverTime: 1000,
      snapshot: {
        roomCode: '7K4A9B',
        hostSeatId: 's0',
        loungeId: 'monte-carlo',
        startingBankroll: 2500,
        maxSeats: 4,
        fillWithAi: false,
        phase: 'betting',
        phaseDeadlineMs: null,
        serverNowMs: 1000,
        shoeRemaining: 312,
        shoeSize: 312,
        reshuffledThisRound: false,
        activeTurnSeatId: null,
        activeHandIndex: 0,
        dealerCards: [],
        seats: [
          {
            seatId: 's0',
            seatIndex: 0,
            nickname: 'Player',
            connected: true,
            bankroll: 5000,
            rebuys: 1,
            netProfit: 0,
            stagedBet: 0,
            stagedSideBets: { perfectPairs: 0, twentyOnePlusThree: 0 },
            sideBetResults: [],
            hands: [],
            insuranceBet: 0,
            insuranceOutcome: 'none',
            insuranceDecided: false,
            ready: false,
            status: 'active'
          }
        ],
        aiSeats: [],
        chat: [],
        scoreboard: [{ seatId: 's0', nickname: 'Player', bankroll: 5000, rebuys: 1, netProfit: 0 }]
      }
    })

    expect(mp.inRoom).toBe(true)
    expect(mp.localSeat?.bankroll).toBe(5000)
    expect(game.round.bankroll).toBe(soloBankrollBefore)
    expect(game.stats.roundsPlayed).toBe(0)
  })

  it('plays friend sound events and stores temporary emote bubbles per seat', () => {
    const knockSpy = vi.spyOn(soundManager, 'playTableKnock')
    const mp = useMultiplayerStore()
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 2000,
      snapshot: {
        roomCode: '7K4A9B',
        hostSeatId: 's0',
        loungeId: 'lounge',
        startingBankroll: 1000,
        maxSeats: 3,
        fillWithAi: false,
        phase: 'player-turns',
        phaseDeadlineMs: 27000,
        serverNowMs: 2000,
        shoeRemaining: 300,
        shoeSize: 312,
        reshuffledThisRound: false,
        activeTurnSeatId: 's1',
        activeHandIndex: 0,
        dealerCards: [],
        seats: [],
        aiSeats: [],
        chat: [],
        scoreboard: []
      },
      events: [
        { id: 'ev1', kind: 'sound', seatId: 's1', sound: 'knock' },
        { id: 'ev2', kind: 'emote', seatId: 's1', emote: 'fire' }
      ]
    })

    expect(knockSpy).toHaveBeenCalledTimes(1)
    expect(mp.activeEmotesBySeat['s1']).toBe('fire')
    knockSpy.mockRestore()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/renderer/src/stores/multiplayerStore.test.ts`
Expected: FAIL with module `./multiplayerStore` not found.

- [ ] **Step 3: Implement `multiplayerClient.ts` and `multiplayerStore.ts`**

- `multiplayerClient.ts`: Wraps `new WebSocket(url)`, tracks open/close/error states, sends `ping` every `15s`, calculates `pingMs` from `pong`, supports clean `disconnect()`, and surfaces `sessionToken` reconnect attempts automatically on unintentional socket drops while inside an active room.
- `multiplayerStore.ts`: Handles `applyServerMessage` (`welcome`, `room_state`, `pong`, `error`), derives `localSeat`, `otherSeats`, `canDeal`/`canAct`, syncs client-side `1s` countdown tick against server clock offset (`serverNowMs - Date.now()`), plays `soundManager` cues from `events`, auto-clears emote bubbles after `2.4s`, tracks `unreadChatCount` when drawer is closed, and translates `MultiplayerErrorCode` cleanly via `t()`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/renderer/src/stores/multiplayerStore.test.ts`
Expected: PASS (2/2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/renderer/src/net/multiplayerClient.ts src/renderer/src/stores/multiplayerStore.ts src/renderer/src/stores/multiplayerStore.test.ts
git commit -m "feat(multiplayer): add WebSocket transport client and isolated multiplayerStore"
```

---

### Task 6: Lobby Entry, Create/Join Modal & Settings Server Config

**Files:**
- Create: `src/renderer/src/components/MultiplayerEntryModal.vue`
- Modify: `src/renderer/src/components/LoungeLobby.vue`
- Modify: `src/renderer/src/components/SettingsModal.vue`

**Interfaces:**
- Consumes: `useMultiplayerStore`, `useGameStore`, `LOUNGE_ORDER` / `LOUNGES` (`@shared/engine/lounges`), `useI18n`.
- Produces: `MultiplayerEntryModal.vue` (`props: { open: boolean }`, `emits: { close: [] }`), `#btn-lobby-multiplayer` button in `LoungeLobby.vue`, and Server URL input inside `SettingsModal.vue`.

- [ ] **Step 1: Create `MultiplayerEntryModal.vue`**

Modal allowing the player to edit nickname (`#input-mp-nickname`), switch between **Create Room** (select Lounge preset, starting bankroll `$500`–`$5,000`, `maxSeats` `2–5`, `fillWithAi` checkbox) and **Join Room** (room code `#input-mp-room-code`), expand/edit Server WebSocket URL (`ws://` / `wss://`), show loading spinner + inline error banner, and submit `mp.createRoom(...)` or `mp.joinRoom(...)` (closing automatically once `mp.inRoom` becomes `true`).

- [ ] **Step 2: Wire Lobby Entry in `LoungeLobby.vue` and Server URL in `SettingsModal.vue`**

- In `LoungeLobby.vue`: Add prominent gold-accented `#btn-lobby-multiplayer` button in the hero header beside tabs (or header controls) to open `MultiplayerEntryModal.vue`.
- In `SettingsModal.vue`: Add an optional compact **Multiplayer Server URL** text input (`#input-mp-server-url`) saving `store.updateSettings({ multiplayerServerUrl })` when valid `ws://` or `wss://` (preserving `modal-panel max-h-[calc(100vh-2rem)] ... overflow-y-auto` class untouched).

- [ ] **Step 3: Verify typecheck & tests**

Run: `npm run typecheck && npx vitest run src/shared/releaseWorkflow.test.ts`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/renderer/src/components/MultiplayerEntryModal.vue src/renderer/src/components/LoungeLobby.vue src/renderer/src/components/SettingsModal.vue
git commit -m "feat(multiplayer): add lobby multiplayer entry modal and server URL setting"
```

---

### Task 7: Live Multiplayer Table & Social Components

**Files:**
- Create: `src/renderer/src/components/FriendSeatCard.vue`
- Create: `src/renderer/src/components/EmoteBar.vue`
- Create: `src/renderer/src/components/RoomChatDrawer.vue`
- Create: `src/renderer/src/components/ScoreboardPopover.vue`
- Create: `src/renderer/src/components/MultiplayerTable.vue`

**Interfaces:**
- Consumes: `useMultiplayerStore`, `useGameStore` (`settings.soundEnabled`, `updateSettings`), `HandArea.vue`, `DealerShoe.vue`, `ChipStack.vue`, `CasinoChip.vue`, `SuitIcon.vue`, `getSideBetOutcomeKey`, `formatChipLabel`.
- Produces: Complete playable online felt view `MultiplayerTable.vue` with synchronized theme (`data-theme` matching room `loungeId` while seated), countdown pills, click-to-copy room code `E21-XXXXXX`, seat cards for friends & AI with live cards/chips/turn indicator/floating emotes, local player's split-capable hands + side bets + rebuy prompt, emote/chat bar, and net-profit scoreboard popover.

- [ ] **Step 1: Build `FriendSeatCard.vue`, `EmoteBar.vue`, `RoomChatDrawer.vue`, and `ScoreboardPopover.vue`**

- `FriendSeatCard.vue`: Shows friend avatar, nickname, host badge (`★`), offline badge (`disconnected`), bankroll, staged bet pill or compact card fan (supporting up to 2 split hands), active turn countdown pulse ring, outcome pill, and animated floating emote pill (`mp.activeEmotesBySeat[seat.seatId]`).
- `EmoteBar.vue`: 6 quick casino reaction buttons (`👏`, `🔥`, `😱`, `🥃`, `💀`, `🃏`) triggering `mp.sendEmote(...)`.
- `RoomChatDrawer.vue`: Slide-up/floating collapsible message list (max 40 entries, plain text escaped via Vue `{{ }}`) with `#input-mp-chat` (`maxlength="140"`), disabling table hotkeys while focused.
- `ScoreboardPopover.vue`: Popover table sorted by `netProfit` descending showing player name, current bankroll, `rebuys`, and colored signed `netProfit`.

- [ ] **Step 2: Build `MultiplayerTable.vue`**

- Uses `useMultiplayerStore` for all actions (betting chips via `CasinoChip.vue`, `Ready` / `Spectate`, `Rebuy` when `bankroll < minBet`, `PP` & `21+3` side bets, Insurance prompt, Hit/Stand/Double/Split action rail) — reusing `HandArea.vue`, `ChipStack.vue`, `DealerShoe.vue` directly so cards and chips share 100% visual parity with solo play!
- Applies active room lounge's `recommendedTheme` dynamically while in the multiplayer table, restoring the user's offline theme upon leaving.

- [ ] **Step 3: Verify typecheck and build**

Run: `npm run typecheck && npm run build`
Expected: PASS with zero TypeScript or bundler errors.

- [ ] **Step 4: Commit**

```bash
git add src/renderer/src/components/FriendSeatCard.vue src/renderer/src/components/EmoteBar.vue src/renderer/src/components/RoomChatDrawer.vue src/renderer/src/components/ScoreboardPopover.vue src/renderer/src/components/MultiplayerTable.vue
git commit -m "feat(multiplayer): build live multiplayer felt table, friend seat cards, emotes, chat, and scoreboard"
```

---

### Task 8: `App.vue` Integration, Keyboard Shortcuts & Docker Docs

**Files:**
- Modify: `src/renderer/src/App.vue`
- Modify: `README.md`
- Modify: `README.tr.md`

**Interfaces:**
- Consumes: `useMultiplayerStore` (`inRoom`, `canAct`, `canBet`, `toggleReady`, `rebuy`, `hit`, `stand`, `doubleDown`, `split`).
- Produces: Seamless top-level view switching (`MultiplayerTable` when `mpStore.inRoom`, `LoungeLobby` / solo table otherwise) plus keyboard shortcut routing when an online room is active and chat input is not focused.

- [ ] **Step 1: Wire `MultiplayerTable.vue` and keyboard handlers in `App.vue`**

- Render `<MultiplayerTable v-if="mpStore.inRoom" key="multiplayer" />` inside `<Transition name="view-fade" mode="out-in">` ahead of `LoungeLobby` / solo table.
- Route `Space`/`Enter` (Ready / Rebuy when eligible), `H`/`S`/`D`/`P` inside `handleKeyDown` to `mpStore` actions when `mpStore.inRoom && !isTextInputFocused` (ensuring chat typing never triggers Hit/Stand!).

- [ ] **Step 2: Document Docker Server Hosting in `README.md` & `README.tr.md`**

Add a short **Self-Hosting the Multiplayer Server (Docker)** section covering `docker compose up -d`, `PORT=3121`, `MAX_ROOMS=50`, `/health` check, and entering the `wss://your-domain` URL in Settings or the Join modal.

- [ ] **Step 3: Run full verification suite & Docker sanity check**

Run:
1. `npm run typecheck`
2. `npm test` (confirm all existing 21 test files + all new protocol, roomEngine, server WebSocket, and multiplayerStore tests pass)
3. `npm run build && npm run build:server`
4. Inspect `grep -rnE "https?://|#17243b|#16233a" src/renderer/src/components/ src/renderer/src/assets/main.css src/renderer/src/App.vue` (must be clean).
5. If Docker daemon is available locally, verify `docker build -t eblackjack-server:test .` succeeds.

- [ ] **Step 4: Commit**

```bash
git add src/renderer/src/App.vue README.md README.tr.md
git commit -m "feat(multiplayer): wire MultiplayerTable into App.vue and document Docker server hosting"
```
