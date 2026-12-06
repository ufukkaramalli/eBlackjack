# eBlackjack — Online Multiplayer Friends Table Design Specification

**Date:** 2026-12-07  
**Scope:** Full project — Authoritative Dockerized WebSocket game server (`server/`), typed shared wire protocol (`src/shared/multiplayer/`), Electron multiplayer client transport & Pinia store, live multi-seat felt table UI, audio/emote/chat cues, and 4-language i18n.

---

## 1. Intent & Why

Single-player `eBlackjack` already features a complete casino engine (`deck`, `hand`, `sideBets`, `lounges`, `tablemates`), bespoke `Architectural Chrome` cards, Stitch-crafted lounge chips, and WebAudio acoustics. Friends living in different homes want to sit around one virtual Blackjack felt together without browser signups, CGNAT connection failures, or sacrificing the tactile feel of the desktop app.

This design introduces drop-in, room-code **Friends Tables** powered by a lightweight authoritative Node.js/TypeScript WebSocket server packaged in Docker. The server reuses `src/shared/engine/` directly so online rules stay identical to solo play while offline solo progression and stats remain completely isolated and network-free.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Zero-Account Room Flow:** Players enter a display name (1–18 chars, persisted locally as a preference) and either **Create Room** (generates 6-character code like `E21-7K4`) or **Join Room** by code.
- **Authoritative Docker WebSocket Server:** Single Node 22 + `ws` server (`server/`) bundled via multi-stage `Dockerfile` and `docker-compose.yml`, sharing `src/shared/engine/` directly with the Electron app.
- **Flexible Drop-In / Drop-Out Economy:** Host picks a starting bankroll (`$500` / `$1,000` / `$2,500` / `$5,000`) and Lounge preset (`lounge`, `monte-carlo`, `high-roller`, `vip-privet`). Players join with that starting bankroll, play freely, may **Rebuy** (`+$startingBankroll`) or switch to **Spectator** at `$0`, and are ranked in the room scoreboard by true **Net Profit** (`bankroll - startingBankroll * (1 + rebuys)`).
- **Full Casino Rules (2-Hand Split Cap):** Supports main bets, **Perfect Pairs** (`up to 25:1`), **21+3** (`up to 100:1`), **2:1 Insurance**, **3:2 Blackjack**, Hit, Stand, Double Down, and Split (capped at **2 hands per player seat** to keep multi-seat rendering crisp). Online rooms are always **unassisted** (no Strategy Coach or Hi-Lo HUD).
- **2–5 Human Seats + Optional AI Fill:** Host chooses `maxSeats` (`2–5`) and optional `fillWithAi`. Up to 2 AI companions from `getLoungeAiProfiles(loungeId)` fill empty seats when fewer than `maxSeats` humans are seated, automatically yielding as real friends join.
- **AFK & Disconnect Resilience:**
  - Betting countdown (`15s`, starts when the first wager is staged; advances immediately once all seated connected players press **Ready**; unbetted seats sit out that hand).
  - Simultaneous Insurance window (`10s`; timeout declines insurance).
  - Turn timer (`25s` per active hand; timeout auto-stands).
  - `30s` reconnect grace using an issued `sessionToken` + automatic host migration if host leaves or stays disconnected for `>15s`.
- **Table Atmosphere & Audio Sync:** Live friend cards/chips, friend action sound events (`card`, `chip`, `knock`, `flip`, `shuffle`, `blackjack`, `emote`), 6 quick table emotes, and a collapsible text chat drawer.
- **4-Language Parity:** All multiplayer UI strings added across `tr`, `en`, `de`, and `la` in `src/shared/i18n/`.

### Non-Goals
- Real-money transactions or accounts/OAuth/passwords.
- Persistent cloud database, cross-session online ELO, or public matchmaking/room browser.
- Web browser SPA target (desktop Electron clients only in v1).
- Strategy Coach or Hi-Lo counting HUD inside online rooms.
- Voice/video chat (WebRTC audio is out of scope; use Discord/system audio alongside `eBlackjack`).

### Anti-Goals
- Never require internet access or a running server for solo offline mode (`LoungeLobby` offline lounges must keep working identically).
- Never send unrevealed `shoe` cards or the dealer's face-down hole card value to any client prior to reveal.
- Never allow a disconnected or idle player to freeze a table indefinitely.
- Never break Electron CSP offline guarantees for `.vue`/`.css` assets (`cardAssets.test.ts`).

---

## 3. Constraints & Integration with Existing Codebase

1. **Content Security Policy (`src/renderer/index.html`):**
   - Update `<meta http-equiv="Content-Security-Policy">` from:
     `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:;`
   - To:
     `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws: wss:;`
   - Only `ws:` and `wss:` connections are permitted; no external HTTP image/script/font URLs are added anywhere.
2. **Engine Reuse (`src/shared/engine/`):**
   - `server/` imports `deck.ts`, `hand.ts`, `sideBets.ts`, `lounges.ts`, `tablemates.ts`, and `chips.ts` directly.
   - Because multiplayer seats support multiple players acting against a shared shoe/dealer (unlike solo 1-player `RoundState`), multiplayer round orchestration lives in a pure, deterministic state-transition module `src/shared/multiplayer/roomEngine.ts` parameterized by a clock + RNG so unit tests run identically in Vitest.
3. **Settings & Persistence Isolation (`src/shared/types.ts`, `src/main/storage.ts`):**
   - Add two optional backward-compatible fields to `GameSettings`:
     - `multiplayerNickname: string` (default `''`, sanitized to trimmed 1–18 chars)
     - `multiplayerServerUrl: string` (default `import.meta.env.VITE_MULTIPLAYER_SERVER_URL ?? 'ws://localhost:3121'`, validated on use to start with `ws://` or `wss://`)
   - Do **NOT** mutate offline `bankroll` or `stats` (`GameStats`, lounge unlocks, badges, strategy history) from online friend rooms. Online balances live purely in server room state (reset per room session).
4. **Store Separation:**
   - Keep `src/renderer/src/stores/gameStore.ts` strictly responsible for solo offline mode.
   - Add dedicated `src/renderer/src/stores/multiplayerStore.ts` + `src/renderer/src/net/multiplayerClient.ts` for online rooms, sharing visual components (`HandArea`, `ChipTray`, `ChipStack`, `ActionBar`, `DealerShoe`) via props or thin wrapper bindings.

---

## 4. Architectural Approaches Considered

1. **Dockerized Node.js + `ws` Authoritative WebSocket Server (`server/`) — *Selected***
   - Pure Node 22 + `ws` server packaged in `Dockerfile` and `docker-compose.yml`.
   - Reuses `src/shared/engine/` directly without rewriting rules; bypasses home router NAT/CGNAT reliably; keeps shoe/hole cards private on server; host migration is effortless because server holds truth.
   - Trade-off: Requires running a lightweight container (~40 MB RAM) on a VPS, PaaS (Fly.io/Railway/Render), or tunneled machine, and configuring its `wss://` (or local `ws://`) URL.
2. **Cloudflare Workers + Durable Objects**
   - Low-ops per-room isolated state, also runs TypeScript.
   - Rejected: Ties deployment to Cloudflare's Durable Objects runtime APIs and `wrangler` tooling; user explicitly preferred portable Docker self-hosting.
3. **WebRTC P2P DataChannel**
   - Eliminates persistent room server runtime.
   - Rejected: Behind CGNAT across different home ISPs, WebRTC still requires external signaling + TURN relay servers, leaks hole/shoe cards to host memory, and drops the whole table whenever host's app closes or sleeps.

---

## 5. Detailed Room Lifecycle & Gameplay Design

### 5.1 Room Creation, Joining & Seating
- **Create Room (`create_room`):** Host provides `nickname` (1–18 chars), `loungeId` (`lounge` | `monte-carlo` | `high-roller` | `vip-privet`), `startingBankroll` (`500 | 1000 | 2500 | 5000`, must be `>= lounge.minBet`), `maxSeats` (`2 | 3 | 4 | 5`), and `fillWithAi` (`boolean`).
  - Note: Classic Lounge's `lounge` preset uses its normal table rules (`6D · H17`, `$5–$500`), **without** Strategy Coach or Hi-Lo HUD.
  - Server creates a 6-char uppercase room code prefixed visually as `E21-XXXXXX` (or 6 alphanumeric chars from `23456789ABCDEFGHJKLMNPQRSTUVWXYZ` avoiding `0/O/1/I`, normalized uppercase without hyphens on lookup) and assigns seat `0` as `hostId`.
- **Join Room (`join_room`):** Client sends `roomCode` + `nickname` (plus optional saved `sessionToken` if reconnecting).
  - If `sessionToken` matches a `disconnected` seat in that room, client reclaims that exact seat, bankroll, rebuy count, and active hand immediately.
  - Otherwise, if connected + grace-period human seats `< maxSeats`, server assigns the lowest open seat (`spectatingNextRound: room.phase !== 'betting'`). Late joiners arriving mid-hand watch as active spectators (`bankroll: startingBankroll`, `stagedBet: 0`) and participate automatically when the next `betting` phase opens.
  - If an AI seat exists and `humanCount + aiCount > maxSeats`, server drops AI seats at the start of the next betting phase (never mid-hand) to make room for joined humans; up to 2 AI companions may sit in open slots at a time.

### 5.2 Phase State Machine & Timers

```text
  [lobby/betting] ──(1st bet starts 15s timer OR all connected seats ready)──> [dealing]
         ^                                                                         │
         │                                               (dealer Ace upcard) ─────┼──> [insurance (10s)]
         │                                                                         v          │
  [round-over (4.5s)] <── [dealer-turn] <── [ai-turns] <── [player-turns (25s/turn)] <───────┘
```

1. **`betting` Phase:**
   - Players stage main bet chips (`add_chip`, `clear_bet`, `rebet`, `double_bet`, `all_in`) and side bets (`set_side_bet` for `perfectPairs` / `twentyOnePlusThree`), validated strictly against seat `bankroll` and `lounge` min/max limits (`minBet`, `maxBet`, `maxSideBet`).
   - Staging or modifying any bet cancels `ready` if the user toggles `set_ready`.
   - **Countdown rule:** Until at least 1 connected human has a valid main bet `>= lounge.minBet`, no countdown runs (`phaseDeadlineMs: null` — room waits calmly while friends arrive or chat). Once at least 1 valid bet is placed, a **15-second** countdown begins (`phaseDeadlineMs`).
   - Countdown ends early when every connected human seat either has clicked **Ready** with a valid bet or has clicked Ready as a spectator (`$0` bet).
   - When the timer expires (or all ready): any connected human seat with `stagedBet > 0 && stagedBet < lounge.minBet` has their staged bet refunded/cleared and sits out the round as a spectator for that hand. If zero players (including AI) have a valid bet, countdown resets cleanly to `null` instead of dealing an empty table.
2. **`dealing` Phase:**
   - Server draws from shared shoe (auto-reshuffling with `cutCard` threshold via `drawFromShoe`, emitting `shuffle` sound event if reshuffled) in authentic order: 1st card per active seat, dealer upcard, 2nd card per active seat, dealer hidden hole card, plus 2 cards to up to 2 active AI seats if `fillWithAi` is enabled.
   - Server settles Perfect Pairs & 21+3 side bets immediately once initial cards are dealt and credits payouts to seat bankrolls.
   - Dealing broadcasts carry phased timestamps/sound cues (`soundEvents`) so all clients render smooth deal pacing without blocking server authority (~`1.2s` before first turn opens).
   - Natural check:
     - If dealer upcard is `A`, room transitions to `insurance` (`10s` deadline). Otherwise, if dealer has natural `21` (e.g. `10`-value upcard + hidden `A`), dealer reveals hole card immediately and transitions straight to `round-over` settlement!
3. **`insurance` Phase (`10s`):**
   - Active seats whose `bankroll >= Math.floor(bet / 2)` can send `insurance_decision` (`take: true | false`); others resolve automatically.
   - Ends immediately once all eligible seats answer, or after `10s` (default `take: false`).
   - Resolves insurance (`2:1` if dealer has Blackjack -> reveal hole card and skip to `round-over`; otherwise collect insurance stakes and proceed to `player-turns`, auto-standing any seat with natural Blackjack).
4. **`player-turns` Phase (`25s` per active hand):**
   - Advances sequentially from lowest active seat index (and hand index `0`, then `1` if split) whose hand is not already resolved (`blackjack` or `21`).
   - Valid actions: `hit`, `stand`, `double` (first 2 cards + sufficient bankroll), `split` (2 equal-rank cards, sufficient bankroll, currently only `1` hand on that seat -> max **2 hands per seat**; Split Aces receive 1 card per hand and auto-stand).
   - Validated strictly by `seatId` + `sessionToken` matching `activeTurnSeatId` and `activeHandIndex`.
   - If the `25s` turn timer expires OR the active seat's socket is currently `disconnected`, server automatically performs `stand` and advances.
5. **`ai-turns` & `dealer-turn` Phases:**
   - Server steps any seated AI companions sequentially (~`450ms` per action) using `decideAiAction`, emitting state + `card` sound hints.
   - Dealer reveals hole card (`flip` sound), draws per `lounge.defaultDealerHitsSoft17` (`H17` for `lounge`, `S17` for `monte-carlo`/`high-roller`/`vip-privet`) with ~`550ms` per card, then runs settlement for all active human & AI hands (`3:2` Blackjack, `1:1` win, push, bust/lose).
6. **`round-over` Phase (`4.5s`):**
   - Server updates each seat's `netProfit`, emits settlement summary & sound cue per client, and starts a `4.5s` auto-advance timer back to `betting` (or advances immediately once all connected seats send `set_ready`, e.g., when someone clicks `Rebuy` or `Next Hand`).

### 5.3 Busting, Rebuy, Spectator Mode & Reconnect / Host Migration
- **Rebuy (`rebuy`):** Allowed during `betting` or `round-over` whenever `seat.bankroll < lounge.minBet`. Adds `room.startingBankroll` to `seat.bankroll`, increments `seat.rebuys += 1`, and recomputes `netProfit = bankroll - startingBankroll * (1 + rebuys)` so scoreboard ranking stays strictly fair.
- **Spectator Mode:** Any player who chooses not to bet (`stagedBet === 0`, including `$0` busted players who prefer watching) remains seated, can chat/react, and is marked `status: 'spectating'` during active rounds.
- **Disconnect & Reconnect (`30s` grace):**
  - Ping/pong heartbeat every `15s` (drop dead sockets after `35s` silence).
  - If a client disconnects mid-session, seat state becomes `connected: false`, `disconnectDeadlineMs = now + 30_000`.
  - If it is (or becomes) their turn while disconnected, server auto-stands immediately.
  - Reconnecting with matching `(roomCode, sessionToken)` restores the connection cleanly without losing bankroll or active cards.
  - After `30s` disconnected, seat is removed (immediately if in `betting`/`round-over`, or deferred cleanly until current hand settles if mid-hand so payouts finish properly).
- **Host Migration:** If the current host leaves (`leave_room`), is removed after grace expiry, or remains disconnected for `>15s` while connected players exist, host role transfers automatically to the lowest-index connected seat. When a room has `0` connected players and `0` grace-period players (or `30 min` total inactivity), the room is garbage-collected.

### 5.4 Interactions, Sound Events & Unassisted Rule
- **6 Emotes (`send_emote`):** `'clap' | 'fire' | 'shock' | 'drink' | 'skull' | 'card'`, rate-limited to `1` every `1.5s` per seat, displayed as an ephemeral floating badge over that player's seat card for `2.4s`.
- **Short Room Chat (`send_chat`):** Up to `140` chars (trimmed, rejected if blank), max `1` message every `1s` per seat, capped ring buffer of latest `40` messages synced in `PublicRoomSnapshot`. Server treats text purely as plain text (no HTML evaluation in Vue template interpolation `{{ msg.text }}`).
- **Friend Audio Cues:** Messages carrying transient `events: TableAudioEvent[]` let every client trigger `soundManager` locally (`playCard`, `playChip`, `playTableKnock` when a friend clicks Stand, `playFlip`, `playShuffle`, `playBlackjack`) matching local volume/mute settings.

---

## 6. Wire Protocol & Security Contract (`src/shared/multiplayer/protocol.ts`)

### Client -> Server (`ClientMessage`)
- `{ type: 'create_room', nickname: string, loungeId: LoungeId, startingBankroll: number, maxSeats: number, fillWithAi: boolean }`
- `{ type: 'join_room', roomCode: string, nickname: string, sessionToken?: string }`
- `{ type: 'leave_room' }`
- `{ type: 'add_chip', amount: number }`
- `{ type: 'set_bet', amount: number }` (covers rebet / double / all-in / clear with server validation)
- `{ type: 'set_side_bet', sideBet: SideBetType, action: 'add' | 'clear' }`
- `{ type: 'set_ready', ready: boolean }`
- `{ type: 'insurance_decision', take: boolean }`
- `{ type: 'player_action', action: 'hit' | 'stand' | 'double' | 'split' }`
- `{ type: 'rebuy' }`
- `{ type: 'send_emote', emote: EmoteId }`
- `{ type: 'send_chat', text: string }`
- `{ type: 'ping', clientTime: number }`

### Server -> Client (`ServerMessage`)
- `{ type: 'welcome', seatId: string, sessionToken: string, snapshot: PublicRoomSnapshot, serverTime: number }`
- `{ type: 'room_state', snapshot: PublicRoomSnapshot, events?: RoomEvent[], serverTime: number }`
- `{ type: 'error', code: MultiplayerErrorCode, message: string }`
- `{ type: 'pong', clientTime: number, serverTime: number }`

### `PublicRoomSnapshot` & Hole-Card Sanitization
- Contains: `roomCode`, `hostSeatId`, `loungeId`, `startingBankroll`, `maxSeats`, `fillWithAi`, `phase`, `phaseDeadlineMs`, `serverNowMs`, `shoeRemaining`, `shoeSize`, `reshuffledThisRound`, `activeTurnSeatId`, `activeHandIndex`, `dealerCards: PublicCard[]`, `seats: PublicPlayerSeat[]`, `aiSeats: AiSeatState[]`, `chat: ChatMessage[]`, and `scoreboard: ScoreboardEntry[]`.
- `PublicCard` omits hidden identity: `{ id: string, faceUp: boolean, rank?: Rank, suit?: Suit }`. Until the dealer hole card flips face-up (`dealer-turn` or natural reveal), `buildPublicSnapshot()` strips `rank` and `suit` (`faceUp: false`), and **never** includes `shoe` cards anywhere in `ServerMessage`.

---

## 7. Renderer UI Architecture

- **Lobby Entry (`LoungeLobby.vue` + `MultiplayerEntryModal.vue`):**
  - Keep the 2x2 solo lounges prominent and add a highlighted **"Play with Friends (Online)"** action button/card in the lobby hero/header.
  - `MultiplayerEntryModal.vue` lets the user set nickname, pick **Create Room** or **Join by Code**, and optionally edit/test Server URL (`ws://` / `wss://`) + view connection status/error feedback.
- **Online Felt View (`App.vue` + `MultiplayerTable.vue`):**
  - Switched cleanly via `multiplayerStore.inRoom` (using the existing `view-fade` transition).
  - Top chrome mirrors `TopBar.vue` aesthetics: Brand + Active Lounge pill (`6D · H17` / `S17`) + Click-to-copy Room Code badge (`E21-7K4`) + `← Leave Room` on the left; Session Bankroll (with `Rebuy` badge when eligible), Scoreboard popover trigger, Server Ping indicator, and Sound toggle on the right.
  - Upper arena: `DealerShoe` (`shoeRemaining` / `shoeSize`) + shared Dealer `HandArea`.
  - Middle arc: Horizontal row of `FriendSeatCard.vue` (other connected friends + seated AI companions), showing avatar/nickname/host crown, bankroll, staged chips or mini card fan, score pill, active turn countdown ring, outcome pill, and floating 2.4s Emote bubble.
  - Lower spotlight: Local player's large `HandArea` (supporting up to 2 split hands) flanked by clickable `PP` and `21+3` side-bet circles + active Rebuy prompt if busted.
  - Bottom fixed rail (`h-[90px]`): Left quick **Emote Bar** (6 casino reactions) + **Chat Drawer** toggle (with unread dot), right `ChipTray` (during `betting`, with **Ready** toggle) or `ActionBar` (during `insurance` / `player-turns` with 25s countdown bar). Reuses existing keyboard shortcuts (`Space`, `H`, `S`, `D`, `P`, `Esc`) when chat input is not focused.

---

## 8. Docker Packaging & Deployment (`server/`, `Dockerfile`, `docker-compose.yml`)

- **`tsconfig.server.json`:** Compiles `server/src/index.ts` (resolving `@shared/*` -> `src/shared/*`) into `dist/server/` with Node 22 ESM/CommonJS compatibility.
- **HTTP + WS Multiplexing:** Single Node `http.Server` listens on `process.env.PORT || 3121`, serves `GET /health` (`200 OK { ok: true, rooms, clients }`), and upgrades `/ws` (or `/`) to WebSocket via `ws`.
- **Resource Guards:** `MAX_ROOMS` (default `50`), `MAX_PAYLOAD_BYTES` (`4096`), 30-minute idle room GC, graceful `SIGTERM` / `SIGINT` shutdown notifying connected sockets cleanly.
- **Multi-stage `Dockerfile`:** Stage 1 installs deps and compiles `dist/server`; Stage 2 runs on `node:22-alpine` with production deps only (`ws`) as non-root `node` user exposing `3121` with `HEALTHCHECK` against `/health`.
- **`docker-compose.yml`:** Ready-to-run `eblackjack-server` service with port `3121:3121`, `restart: unless-stopped`, and configurable `PORT` / `MAX_ROOMS` env vars.

---

## 9. Left to the Builder

- Exact Tailwind utility classes, responsive seat-card breakpoints across `900px–1600px` Electron windows, and CSS animation keyframes for floating emote bubbles.
- Reconnect exponential backoff schedule on client WebSocket drops (`multiplayerClient.ts`).
- Internal unit/integration test file structure (e.g., `roomEngine.test.ts`, `protocol.test.ts`, `multiplayerStore.test.ts`) so long as all protocol validation, hidden-card sanitization, timer edge cases, split/insurance/side-bet payouts, rebuy net calculation, and host migration are thoroughly tested.
- Package bundling details (`package.json` `devDependencies`/`dependencies` split for `ws`, `@types/ws`, and Docker build context via `.dockerignore`).
