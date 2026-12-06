## Summary

<!-- Briefly describe what this PR changes and why. -->

## Type of Change (Semantic Release)

- [ ] `feat:` New feature (triggers a **minor** release)
- [ ] `fix:` / `perf:` / `refactor:` Bug fix, performance, or refactor (triggers a **patch** release)
- [ ] `BREAKING CHANGE:` Breaking change (triggers a **major** release)
- [ ] `docs:` / `chore:` / `test:` / `ci:` Documentation, maintenance, tests, or CI (no release)

## Affected Areas

- [ ] Game Engine & Progression (`src/shared/engine/`: Blackjack, Lounges, Side Bets, Chips, Tablemates, Analytics)
- [ ] Strategy Coach & Hi-Lo Counter (`CoachHud`, `strategy.ts`, `counting.ts`)
- [ ] Renderer UI, Cards, Chips & WebAudio (`src/renderer/`)
- [ ] Localization (`src/shared/i18n/`: `tr`, `en`, `de`, `la`)
- [ ] Main Process, Persistence & Auto-Updater (`src/main/`, `src/preload/`)
- [ ] Docs / CI Workflows (`README.md`, `README.tr.md`, `.github/`)

## Verification Checklist

- [ ] `npm run typecheck` passes with zero errors (`tsc` + `vue-tsc`)
- [ ] `npm test` passes with all Vitest suites green
- [ ] `npm run build` succeeds (`out/main`, `out/preload`, `out/renderer`)
- [ ] All 4 i18n dictionaries (`tr`, `en`, `de`, `la`) keep exact key and placeholder parity
- [ ] Offline/CSP hygiene preserved (no external `http(s)://` URLs in `.vue` or `.css` assets)
- [ ] Persisted `blackjack-state.json` schema changes remain backward-compatible with older saves
- [ ] Manually smoke-tested in `npm run dev` (lobby, table play, modals)

## Screenshots / Notes

<!-- Attach screenshots or notes for UI, audio, or rule changes if helpful. -->
