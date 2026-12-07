**English** | [Türkçe](README.tr.md)

<p align="center">
  <img src="src/renderer/src/assets/logo-mark.png" alt="eBlackjack e21 Logo" width="84" />
</p>

<h1 align="center">eBlackjack (e21)</h1>

<p align="center">
  A multi-platform desktop Blackjack trainer &amp; online <strong>Friends Table</strong> client built with <strong>Electron</strong>, <strong>Vue 3</strong>, <strong>TypeScript</strong>, <strong>Pinia</strong>, <strong>Tailwind CSS</strong>, and an optional self-hosted <strong>Node.js + Docker WebSocket</strong> server for Windows, macOS, and Linux.
</p>

---

## Features

### Full Casino Rules & Side Bets
- **Complete Blackjack Engine:** Hit, Stand, Double Down, Split (up to 4 hands, with Split Aces rule), 2:1 Insurance vs. Dealer Ace, and 3:2 natural Blackjack payouts.
- **Side Bets:**
  - **Perfect Pairs** (up to `25:1`): Mixed Pair (`5:1`), Colored Pair (`12:1`), and Perfect Pair (`25:1`).
  - **21+3** (up to `100:1`): Flush (`5:1`), Straight (`10:1`), Three of a Kind (`30:1`), Straight Flush (`40:1`), and Suited Trips (`100:1`).

### Progressive VIP Lounges & Table Rules
- Starts in a full-screen **Lounge Lobby** where you pick a table matched to your bankroll and skill tier (`← Leave Table` returns to the lobby between hands).
- Each lounge owns its own felt theme, shoe depth, Soft 17 rule, chip denominations, betting limits, AI tablemates, and training availability:

| Lounge | Felt Theme | Shoe & Rule | Table Limits | Chips | AI Tablemates | Coach & Hi-Lo | Unlock Requirement |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Classic Lounge** | Emerald | `6D · H17` | `$5 – $500` | `$5, $25, $50, $100` | Clara & Marco | Active (Training Mode) | Unlocked by default |
| **Monte Carlo** | Midnight | `6D · S17` | `$25 – $1,500` | `$25, $50, $100, $500` | Vesper & Julian | Unassisted | `$1,500` bankroll or `6` hands |
| **High Roller** | Burgundy | `8D · S17` | `$100 – $5,000` | `$100, $250, $500, $1K` | Elena & Viktor | Unassisted | `$3,500` bankroll or `15` hands |
| **VIP Private Room** | Obsidian | `4D · S17` | `$250 – $25,000` | `$250, $500, $1K, $2.5K` | Aurelia & Maximus | Unassisted | `$7,500` bankroll or `30` hands |

### Classic Lounge Strategy Coach & Honest Hi-Lo Counter
- **Fixed Beginner Training Mode:** Active exclusively in **Classic Lounge** so new players learn optimal decisions before advancing to unassisted upper lounges.
- **Live Move Advice (`💡` Toggle & Button Highlight):** Enabled by default in Classic Lounge with `★` action-button highlighting and plain-language explanations; toggle automatic hints off anytime right from the `CoachHud` for self-testing or peek per hand.
- **Honest Hi-Lo Running & True Count:** Only exposed face-up cards (including dealer upcard and exposed AI tablemate cards) update the Running Count (`2–6: +1`, `7–9: 0`, `10–A: -1`), True Count, remaining decks, and bet spread hints. Includes an eye-mask self-test toggle and a quick `?` Hi-Lo guide popover.
- **Post-Decision Feedback:** Immediate feedback toast after each move while silent strategy accuracy continues tracking across all lounges.

### AI Tablemates
- Two distinct AI companions sit beside your spot in every lounge (configurable in Settings), playing their own hands (`Hit`, `Stand`, `Double`) before the dealer reveals the hole card.
- All exposed AI cards count honestly into the shoe depletion and Hi-Lo card count.

### Online Multiplayer Friends Tables
- **Zero-Account Room Codes (`E21-XXXXXX`):** Open **Play with Friends** right from the Lounge Lobby to create or join a live table for **2–5 players**. The host chooses a lounge ruleset (`Classic Lounge`, `Monte Carlo`, `High Roller`, or `VIP Private Room`), starting bankroll (`$500`, `$1,000`, `$2,500`, or `$5,000`), and optional AI fill (up to `2` AI companions that automatically step aside as friends join).
- **Authoritative Server & Strict Solo Isolation:** The WebSocket server executes `src/shared/engine/` directly (main bets, **Perfect Pairs**, **21+3**, **2:1 Insurance**, **3:2 Blackjack**, and a **2-hand Split cap**), strips unrevealed shoe and dealer hole cards from client snapshots, keeps all online rooms **strictly unassisted** (no Strategy Coach or Hi-Lo HUD), and never modifies your offline solo bankroll or stats.
- **Drop-In Economy, Rebuy & Scoreboard:** Friends can join or leave freely, watch as **Spectators**, or click **Rebuy** (`+startingBankroll`) when busted — ranked fairly in the live **Scoreboard** popover by `Net Profit = bankroll - startingBankroll × (1 + rebuys)`.
- **AFK Timers, Reconnect & Host Migration:** `15s` betting countdown (begins on the first valid bet, or deals immediately when everyone marks Ready), `10s` insurance window, `25s` per-turn timer (auto-stand on timeout or disconnect), `4.5s` round reset, `30s` `sessionToken` reconnect grace period, and automatic host migration (`15s` on disconnect or immediate on leave).
- **Live Table Atmosphere:** Real-time friend seat cards with turn countdown rings, synchronized friend audio cues (`card`, `chip`, `knock`, `flip`, `shuffle`, `blackjack`), 6 quick casino emotes (`👏 🔥 😱 🥃 💀 🃏`), and a collapsible 140-char room chat drawer.

### Architectural Chrome Visuals & Acoustic Audio
- **Custom Card & Chip Craft:** Frameless `Architectural Chrome` playing cards with bespoke full-bleed `J / Q / K` court portraits, authentic 2–10 pip geometry, smooth GPU-composited deal glides and 3D card flips, plus a riffle-animated dealer shoe.
- **Lounge-Tailored Casino Chips:** Vector clay-ceramic and brushed-metal chips (`$1` to `$2.5K`) with per-theme edge patterns (`classic-bars`, `monte-carlo-notches`, `royal-chevrons`, `obsidian-vault`) and stacked 3D felt chip columns.
- **Procedural Web Audio Engine:** Realistic card flick/flip, ceramic chip clinks, wooden table knock-knock sound on Stand, riffle shuffle audio, win/blackjack/side-bet chimes, and optional lounge ambience — generated completely offline with the Web Audio API.

### 3-Tab Analytics & Achievements
- **Overview Tab:** Win Rate, Net Profit & ROI %, Peak Bankroll & Biggest Win, Best & Active Streak, visual Outcome Distribution bar, Side Bets & Collection progress, Per-Lounge performance breakdown (`hands`, `win %`, `net`), and an interactive **SVG Bankroll Chart** with baseline/peak markers and hover step inspection.
- **Strategy Tab:** Circular SVG accuracy ring, `S / A / B / C / D` grade, optimal decision count, horizontal mistake bars (`Hard`, `Soft`, `Pair`, `Insurance`), and a personalized Focus Recommendation.
- **Round History Tab:** Filterable last-30-rounds log (`All`, `Wins`, `Losses`, `Blackjack`) with lounge badges, dealer total, wager, post-round bankroll, and net result, plus a 2-click confirmed stats reset.
- **8 Unlockable Badges:** Tracked milestones from first round and Hot Streak (`3+` wins) to Side Bet jackpots and VIP Private Room progression.

### 4-Language Interface
Switchable live in Turkish (**TR**), English (**EN**), German (**DE**), and Latin (**LA**) with full dictionary parity and automatic HTML `lang` updates.

### Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Space` / `Enter` | Deal / Re-bet (or Ready / Rebuy in Multiplayer) |
| `H` | Hit |
| `S` | Stand |
| `D` | Double Down |
| `P` | Split |
| `Esc` | Close open modal, scoreboard, or room chat |

---

## Self-Hosting the Multiplayer Server (Docker)

Run the lightweight authoritative Node 22 + `ws` server on a VPS, PaaS, or local host via Docker (runs as non-root `node` on `node:22-alpine` with a `4096`-byte payload limit, `15s` heartbeat, and `30m` idle room cleanup):

```bash
docker compose up -d
```

Or build and launch directly with Node.js:

```bash
npm run build:server
npm run start:server
```

- **Environment variables:** `PORT=3121` (mapped `${PORT:-3121}:3121` in `docker-compose.yml`) and `MAX_ROOMS=50`; renderer builds also accept `VITE_MULTIPLAYER_SERVER_URL` as the default client fallback instead of `ws://localhost:3121`.
- **Health check:** Verify the server is running via `GET /health` (e.g. `curl http://localhost:3121/health`), which returns JSON:
  ```json
  { "ok": true, "rooms": 0, "clients": 0 }
  ```
- **Connect from the app:** Behind a TLS reverse proxy (recommended for public hosting over the internet), enter your `wss://your-domain` URL (or `ws://host:3121` on a LAN/local host) in **Settings** (**Multiplayer Server URL**) or directly under **Server URL** inside the **Friends Table** (**Create Table** / **Join Table**) modal from the Lobby.

---

## Installation & Running

```bash
git clone https://github.com/ufukkaramalli/eBlackjack.git
cd eBlackjack
npm install
npm run dev
```

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Starts Electron + Vite renderer in development mode with HMR |
| `npm run test` | Runs the full Vitest unit test suite |
| `npm run test:watch` | Runs Vitest in watch mode |
| `npm run typecheck` | Runs TypeScript checks (`tsc` for node + `vue-tsc` for web) |
| `npm run build` | Type-checks and builds production bundles into `out/` |
| `npm run build:server` | Compiles the standalone multiplayer WebSocket server into `dist/server/` |
| `npm run start:server` | Runs the compiled multiplayer server (`node dist/server/server/src/index.js`) |
| `npm run start` | Previews the built Electron application (`electron-vite preview`) |
| `npm run release:dry` | Runs `semantic-release` locally in dry-run mode |
| `npm run build:unpack` | Builds unpacked app directory via `electron-builder --dir` |
| `npm run build:win` | Packages Windows installers (`.exe` NSIS & portable) |
| `npm run build:mac` | Packages macOS builds (`.dmg` & `.zip`) |
| `npm run build:linux` | Packages Linux builds (`.AppImage` & `.deb`) |

## Project Structure

```text
Dockerfile
docker-compose.yml
tsconfig.server.json
server/
└── src/         # Authoritative multiplayer HTTP (/health) + WebSocket room server
src/
├── main/        # Electron main process, atomic JSON persistence, auto-updater
├── preload/     # Context-isolated window.blackjackAPI bridge
├── renderer/    # Vue 3 + Pinia UI, Lobby, Solo & Multiplayer Felt Tables, WebAudio
└── shared/      # Pure Blackjack, Strategy, Hi-Lo, Lounges, Side Bets, Multiplayer Protocol/Engine & i18n
```

---

## Versioning, Updates & CI/CD

- **Branch Protection (`main`):** Direct pushes and force-pushes are disabled; changes land via Pull Requests after passing CI checks (`typecheck`, `test`, `build`).
- **Automated Releases (`semantic-release`):** Merging [Conventional Commits](https://www.conventionalcommits.org/) into `main` calculates the next version (`fix:`/`perf:`/`refactor:` → Patch, `feat:` → Minor, `feat!:`/`BREAKING CHANGE:` → Major), creates the GitHub Release + `vX.Y.Z` tag, and updates `package.json` & `CHANGELOG.md`.
- **Multi-Platform Installers (`build-release.yml`):** Automatically builds unsigned Windows (`.exe` NSIS & portable), macOS (`arm64` & `x64` `.dmg`/`.zip`), and Linux (`.AppImage` & `.deb`) artifacts and attaches them to the corresponding GitHub Release.
- **In-App Auto-Updater:** Checks GitHub Releases on launch and inside **Settings**, supporting in-app download progress, one-click restart & install (`electron-updater`), or browser download fallback.

## License

[MIT](package.json)
