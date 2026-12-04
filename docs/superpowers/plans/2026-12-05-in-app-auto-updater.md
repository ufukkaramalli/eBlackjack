# In-App Auto-Updater (`electron-updater`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add user-approved in-app automatic updates via `electron-updater` for Windows NSIS and Linux AppImage builds while gracefully falling back to the existing GitHub Releases browser download link on unsigned macOS, Windows portable, Linux `.deb`, and dev builds.

**Architecture:** A pure, dependency-injected `createUpdateController` in `src/main/autoUpdater.ts` detects runtime auto-update support and manages a unified `UpdateState` state machine backed either by `electron-updater` (`autoDownload: false`, `autoInstallOnAppQuit: true`, `allowPrerelease: false`) or the existing `checkForGitHubUpdate` fallback. `src/main/index.ts` and `src/preload/index.ts` bridge check/download/install commands and push progress events to `gameStore.ts`, which drives `App.vue` and `SettingsModal.vue`.

**Tech Stack:** Electron 45, `electron-builder` 26, `electron-updater`, electron-vite 6, Vue 3, Pinia 4, TypeScript 5, Tailwind CSS 4, Vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-05-in-app-auto-updater-design.md`

## Global Constraints

- Builds remain unsigned (`CSC_IDENTITY_AUTO_DISCOVERY: 'false'`) and `electron-builder` always runs with `--publish never`; uploads happen solely via `gh release upload ... --clobber` without `release/*`.
- Downloads require explicit user action (`autoDownload = false`); `autoInstallOnAppQuit = true`; `allowPrerelease = false`.
- Offline/network/API failures must never throw unhandled errors or pop up native error dialogs.
- `shell.openExternal` remains strictly allowlisted to `https://github.com/ufukkaramalli/eBlackjack/...` via `isAllowedReleaseUrl`.
- `npm run typecheck`, `npm test`, and `npm run build` must all pass cleanly.

## Review Focus

- **Check triggered mid-download or after download completes:** Calling `checkForUpdates()` while `status` is `'downloading'` or `'downloaded'` must return the current state without resetting progress or losing the ready-to-install state.
- **Duplicate download clicks or invalid download calls:** Calling `downloadUpdate()` while already `'downloading'` or `'downloaded'`, when no update is available, or in `'manual'` mode must be an idempotent no-op without calling `adapter.downloadUpdate()` again.
- **Network failure mid-download:** An error during download must set `status: 'error'` while preserving `latestVersion` and a safe `releaseUrl` (falling back to `DEFAULT_RELEASES_URL`) so the user can retry in-app (`downloadUpdate()` allowed from `'error'` when `latestVersion` is set) or open the browser download fallback.
- **Unsupported runtime packages:** `isAutoUpdateSupported` must return `false` for dev (`!isPackaged`), unsigned macOS (`darwin`), Windows portable (`PORTABLE_EXECUTABLE_DIR` set), and Linux `.deb`/unpacked (`APPIMAGE` unset), routing all four cleanly to `mode: 'manual'`.
- **Destroyed BrowserWindow during async progress events:** State broadcasts in `src/main/index.ts` must guard with `!win.isDestroyed()` before calling `win.webContents.send(...)`, and `App.vue` must invoke the unsubscribe callback returned by `onUpdateStateChange` on unmount.

---

### Task 1: Package Dependency, `electron-builder.yml` Publish Config & CI Metadata Uploads

**Files:**
- Modify: `package.json`
- Modify: `electron-builder.yml`
- Modify: `.github/workflows/build-release.yml`
- Test: `src/shared/releaseWorkflow.test.ts`

**Interfaces:**
- Consumes: Existing `electron-builder.yml`, `.github/workflows/build-release.yml`, `package.json`.
- Produces: `electron-updater` installed in `package.json` `dependencies`; GitHub `publish` block in `electron-builder.yml`; explicit `latest.yml`, `latest-linux.yml`, `*.blockmap` upload patterns in `.github/workflows/build-release.yml`.

- [ ] **Step 1: Write the failing tests in `src/shared/releaseWorkflow.test.ts`**

Add two test cases inside `describe('release CI workflows and electron-builder config', ...)`:

```ts
  it('configures GitHub publish metadata and electron-updater dependency for in-app updates', () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>
    }
    expect(pkg.dependencies).toHaveProperty('electron-updater')

    const builderDoc = yaml.load(
      readFileSync(resolve(ROOT, 'electron-builder.yml'), 'utf8')
    ) as { publish?: Array<Record<string, unknown>> | Record<string, unknown> }
    const publishEntries = Array.isArray(builderDoc.publish)
      ? builderDoc.publish
      : builderDoc.publish
        ? [builderDoc.publish]
        : []
    expect(publishEntries).toContainEqual(
      expect.objectContaining({
        provider: 'github',
        owner: 'ufukkaramalli',
        repo: 'eBlackjack'
      })
    )
  })

  it('uploads electron-updater metadata files (latest.yml, latest-linux.yml, blockmap) in build-release.yml', () => {
    const content = readFileSync(
      resolve(ROOT, '.github/workflows/build-release.yml'),
      'utf8'
    )
    expect(content).toContain('release/latest.yml')
    expect(content).toContain('release/latest-linux.yml')
    expect(content).toContain('release/*.blockmap')
  })
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/shared/releaseWorkflow.test.ts`
Expected: FAIL — `electron-updater` missing from `package.json`, `publish` missing from `electron-builder.yml`, and metadata files missing from `build-release.yml`.

- [ ] **Step 3: Install `electron-updater` and update `electron-builder.yml` + `.github/workflows/build-release.yml`**

1. Run `npm install electron-updater` so it is added to `dependencies` in `package.json` and `package-lock.json`.
2. Add a top-level `publish` section to `electron-builder.yml`:
   ```yaml
   publish:
     provider: github
     owner: ufukkaramalli
     repo: eBlackjack
   ```
3. In `.github/workflows/build-release.yml`, add `release/latest.yml`, `release/latest-linux.yml`, and `release/*.blockmap` to the `files=( ... )` array in the `Upload installers to GitHub Release` step (keep `shopt -s nullglob`, `--publish never`, and never use `release/*`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/shared/releaseWorkflow.test.ts`
Expected: PASS (all tests in `releaseWorkflow.test.ts` green).

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json electron-builder.yml .github/workflows/build-release.yml src/shared/releaseWorkflow.test.ts
git commit -m "chore(release): add electron-updater config and publish metadata uploads"
```

---

### Task 2: Shared `UpdateState` Contract & Dependency-Injected `UpdateController`

**Files:**
- Modify: `src/shared/types.ts:145-162`
- Create: `src/main/autoUpdater.ts`
- Test: `src/main/autoUpdater.test.ts`

**Interfaces:**
- Consumes: `parseSemver` from `@shared/semver`; `checkForGitHubUpdate`, `DEFAULT_RELEASES_URL`, `GITHUB_OWNER`, `GITHUB_REPO`, `isAllowedReleaseUrl` from `./updater`.
- Produces:
  - In `src/shared/types.ts`:
    - `export type UpdateMode = 'auto' | 'manual'`
    - `export type UpdateStatus = 'idle' | 'checking' | 'update-available' | 'downloading' | 'downloaded' | 'up-to-date' | 'error'`
    - `export interface UpdateState { mode: UpdateMode; status: UpdateStatus; currentVersion: string; latestVersion: string | null; releaseUrl: string | null; releaseName: string | null; publishedAt: string | null; downloadPercent: number | null; errorMessage: string | null }`
    - Updated `BlackjackAPI` with `checkForUpdates: () => Promise<UpdateState>`, `getUpdateState: () => Promise<UpdateState>`, `downloadUpdate: () => Promise<UpdateState>`, `installUpdate: () => Promise<boolean>`, `onUpdateStateChange: (listener: (state: UpdateState) => void) => () => void`.
  - In `src/main/autoUpdater.ts`:
    - `export interface RuntimeUpdateEnvironment { isPackaged: boolean; platform: NodeJS.Platform; env: Record<string, string | undefined> }`
    - `export function isAutoUpdateSupported(runtime: RuntimeUpdateEnvironment): boolean`
    - `export interface AutoUpdaterUpdateInfo { version: string; releaseName?: string | null; releaseDate?: string | null }`
    - `export interface AutoUpdaterProgressInfo { percent: number }`
    - `export interface AutoUpdaterAdapter { autoDownload: boolean; autoInstallOnAppQuit: boolean; allowPrerelease: boolean; on(event: 'checking-for-update', listener: () => void): unknown; on(event: 'update-available', listener: (info: AutoUpdaterUpdateInfo) => void): unknown; on(event: 'update-not-available', listener: (info: AutoUpdaterUpdateInfo) => void): unknown; on(event: 'download-progress', listener: (progress: AutoUpdaterProgressInfo) => void): unknown; on(event: 'update-downloaded', listener: (info: AutoUpdaterUpdateInfo) => void): unknown; on(event: 'error', listener: (error: Error) => void): unknown; checkForUpdates(): Promise<unknown>; downloadUpdate(): Promise<unknown>; quitAndInstall(isSilent?: boolean, isForceRunAfter?: boolean): void }`
    - `export interface UpdateController { getState(): UpdateState; subscribe(listener: (state: UpdateState) => void): () => void; checkForUpdates(): Promise<UpdateState>; downloadUpdate(): Promise<UpdateState>; installUpdate(): boolean }`
    - `export function createUpdateController(options: { currentVersion: string; canAutoUpdate: boolean; adapter?: AutoUpdaterAdapter | null; checkManualUpdate?: (currentVersion: string) => Promise<UpdateCheckResult> }): UpdateController`

- [ ] **Step 1: Update `src/shared/types.ts` with `UpdateMode`, `UpdateStatus`, `UpdateState`, and `BlackjackAPI` additions**

Keep `UpdateCheckResult` intact so `src/main/updater.ts` and `src/main/updater.test.ts` remain untouched and green. Add `UpdateMode`, `UpdateStatus`, `UpdateState`, and update `BlackjackAPI` with the exact signatures listed in `Interfaces`.

- [ ] **Step 2: Write the failing unit tests in `src/main/autoUpdater.test.ts`**

Create a lightweight in-memory fake `AutoUpdaterAdapter` (backed by Node `EventEmitter`) and write tests asserting:
1. `isAutoUpdateSupported` returns `true` for packaged `win32` without `PORTABLE_EXECUTABLE_DIR` and packaged `linux` with `APPIMAGE` set; returns `false` for `!isPackaged`, `darwin`, `win32` with `PORTABLE_EXECUTABLE_DIR`, and `linux` without `APPIMAGE`.
2. Manual fallback (`canAutoUpdate: false`): `checkForUpdates()` delegates to `checkManualUpdate`, emits `checking` → `update-available` with `mode: 'manual'`, and `downloadUpdate()` / `installUpdate()` are safe no-ops (`installUpdate()` returns `false`).
3. Auto mode initialization sets `adapter.autoDownload = false`, `adapter.autoInstallOnAppQuit = true`, `adapter.allowPrerelease = false`.
4. Full auto lifecycle: `checkForUpdates()` → `update-available` (sets `latestVersion: '1.3.0'` and `releaseUrl: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0'`) → `downloadUpdate()` → `download-progress` (rounds & clamps to `0..100`, suppresses duplicate integer percent emits) → `update-downloaded` (`status: 'downloaded'`, `downloadPercent: 100`) → `installUpdate()` calls `quitAndInstall(false, true)` and returns `true`.
5. Review Focus guard #1: calling `checkForUpdates()` while `status` is `'downloading'` or `'downloaded'` returns current state without calling `adapter.checkForUpdates()`.
6. Review Focus guard #2: calling `downloadUpdate()` while already `'downloading'` or `'downloaded'`, or while `'up-to-date'`, does not call `adapter.downloadUpdate()`; calling `installUpdate()` before `'downloaded'` returns `false` and does not call `quitAndInstall`.
7. Review Focus guard #3: emitting `'error'` (or rejecting `downloadUpdate()`) mid-download transitions to `status: 'error'` while preserving `latestVersion` and `releaseUrl` (falling back to `DEFAULT_RELEASES_URL` if null), and a subsequent `downloadUpdate()` retries successfully.

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/main/autoUpdater.test.ts`
Expected: FAIL — `./autoUpdater` module does not exist yet.

- [ ] **Step 4: Implement `src/main/autoUpdater.ts`**

Implement `isAutoUpdateSupported` and `createUpdateController` matching the exact signatures in `Interfaces` and passing all tests in `src/main/autoUpdater.test.ts`:
- Never import `electron` or `electron-updater` at top level in `src/main/autoUpdater.ts`.
- If `canAutoUpdate` is `true` but `adapter` is null/undefined, fall back cleanly to `mode: 'manual'`.
- Build release tag URLs as `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tag/v${normalizedVersion}` and pass through `isAllowedReleaseUrl(...) ? candidate : DEFAULT_RELEASES_URL`.
- Deduplicate integer progress updates (`Math.min(100, Math.max(0, Math.round(progress.percent)))`) so identical rounded percents do not re-emit.
- Always return a shallow copy `{ ...state }` from `getState()` and emitted payloads.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/main/updater.test.ts src/main/autoUpdater.test.ts`
Expected: PASS (all tests in both files green).

- [ ] **Step 6: Commit**

```bash
git add src/shared/types.ts src/main/autoUpdater.ts src/main/autoUpdater.test.ts
git commit -m "feat(updater): add UpdateState contract and injectable auto-updater controller"
```

---

### Task 3: Wire `UpdateController` into Main Process & Preload IPC

**Files:**
- Modify: `src/main/index.ts`
- Modify: `src/preload/index.ts`

**Interfaces:**
- Consumes: `createUpdateController`, `isAutoUpdateSupported`, `AutoUpdaterAdapter` from `./autoUpdater`; `UpdateState`, `BlackjackAPI` from `@shared/types`.
- Produces:
  - Main IPC handlers: `blackjack:check-for-updates`, `blackjack:get-update-state`, `blackjack:download-update`, `blackjack:install-update`.
  - Main → Renderer event channel: `blackjack:update-state` sending `UpdateState` to every non-destroyed `BrowserWindow`.
  - Preload `window.blackjackAPI` methods: `getUpdateState`, `downloadUpdate`, `installUpdate`, `onUpdateStateChange`.

- [ ] **Step 1: Wire `createUpdateController` in `src/main/index.ts`**

1. Compute `canAutoUpdate = isAutoUpdateSupported({ isPackaged: app.isPackaged, platform: process.platform, env: process.env })`.
2. Only when `canAutoUpdate` is `true`, lazily load `electron-updater` (`const { autoUpdater } = require('electron-updater')` inside a `try/catch`, falling back to `null` if unavailable so startup can never crash).
3. Instantiate `const updateController = createUpdateController({ currentVersion: app.getVersion(), canAutoUpdate, adapter })` once inside `app.whenReady()`.
4. Subscribe via `updateController.subscribe((state) => { for (const win of BrowserWindow.getAllWindows()) { if (!win.isDestroyed()) win.webContents.send('blackjack:update-state', state) } })`.
5. Register IPC handlers:
   - `blackjack:get-update-state` → `updateController.getState()`
   - `blackjack:check-for-updates` → `updateController.checkForUpdates()`
   - `blackjack:download-update` → `updateController.downloadUpdate()`
   - `blackjack:install-update` → `updateController.installUpdate()`

- [ ] **Step 2: Expose new update methods and event subscription in `src/preload/index.ts`**

Add to `blackjackAPI`:
- `getUpdateState: () => ipcRenderer.invoke('blackjack:get-update-state')`
- `downloadUpdate: () => ipcRenderer.invoke('blackjack:download-update')`
- `installUpdate: () => ipcRenderer.invoke('blackjack:install-update')`
- `onUpdateStateChange: (listener: (state: UpdateState) => void) => { const wrapped = (_event: Electron.IpcRendererEvent, state: UpdateState) => listener(state); ipcRenderer.on('blackjack:update-state', wrapped); return () => { ipcRenderer.removeListener('blackjack:update-state', wrapped) } }`

- [ ] **Step 3: Verify Node/Main/Preload typecheck**

Run: `npm run typecheck:node`
Expected: Exit code 0 (zero TypeScript errors).

- [ ] **Step 4: Commit**

```bash
git add src/main/index.ts src/preload/index.ts
git commit -m "feat(updater): wire auto-updater IPC channels in main and preload"
```

---

### Task 4: Pinia Store, Top Update Banner & Settings Update Controls

**Files:**
- Modify: `src/renderer/src/stores/gameStore.ts`
- Modify: `src/renderer/src/App.vue`
- Modify: `src/renderer/src/components/SettingsModal.vue`
- Test: `src/renderer/src/stores/updateStore.test.ts`

**Interfaces:**
- Consumes: `UpdateState`, `BlackjackAPI` from `@shared/types`.
- Produces:
  - In `useGameStore`: `updateState` (replacing `updateInfo`), `canAutoUpdate`, `hasAvailableUpdate`, `isUpdateDownloading`, `isUpdateDownloaded`, `hasUpdateDownloadError`, `showUpdateBanner`, `startUpdateDownload()`, `installUpdateNow()`, `cleanupUpdateListener()`, keeping `appVersion`, `updateChecking`, `updateDismissed`, `checkForUpdates`, `dismissUpdate`, `openUpdateDownload`.
  - In `App.vue`: non-intrusive top update banner supporting all 5 states from the spec (`[Güncelle]`, live `%` + progress bar, `[Yeniden Başlat ve Güncelle]`, `[Tekrar Dene]` + `[Tarayıcıda İndir]`, manual `[İndir]`) and calling `store.cleanupUpdateListener()` on `onUnmounted`.
  - In `SettingsModal.vue`: "Uygulama Sürümü" card reflecting the same states and buttons, disabling "Kontrol Et" while `store.updateChecking || store.isUpdateDownloading`.

- [ ] **Step 1: Write failing tests in `src/renderer/src/stores/updateStore.test.ts`**

Create a fresh Pinia instance (`setActivePinia(createPinia())`) with a stubbed `globalThis.window = { blackjackAPI: ... }` and test:
1. `init()` subscribes to `onUpdateStateChange` and pushes live `downloading` (`downloadPercent: 42`) and `downloaded` (`downloadPercent: 100`) updates into `store.updateState`, updating `isUpdateDownloading`, `isUpdateDownloaded`, and `showUpdateBanner` (re-opening banner even if previously dismissed when `downloaded` arrives!).
2. `startUpdateDownload()` invokes `window.blackjackAPI.downloadUpdate()` and updates `store.updateState`.
3. `installUpdateNow()` invokes `window.blackjackAPI.installUpdate()` only when `isUpdateDownloaded` is true.
4. When a download error arrives (`status: 'error'`, `mode: 'auto'`, `latestVersion: '1.3.0'`, `releaseUrl: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0'`), `hasUpdateDownloadError` is `true` and `showUpdateBanner` is `true` so retry & browser fallback are reachable.
5. `cleanupUpdateListener()` calls the unsubscribe function returned by `onUpdateStateChange`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/renderer/src/stores/updateStore.test.ts`
Expected: FAIL — `updateState`, `startUpdateDownload`, `installUpdateNow`, `cleanupUpdateListener` not yet implemented in `gameStore.ts`.

- [ ] **Step 3: Implement update state & actions in `src/renderer/src/stores/gameStore.ts`**

- Replace `updateInfo` ref with `updateState = ref<UpdateState | null>(null)`.
- Subscribe once via `window.blackjackAPI?.onUpdateStateChange?.(...)` during `init()`, storing the unsubscribe callback and exposing `cleanupUpdateListener()`.
- When an incoming state transitions to `'downloaded'`, reset `updateDismissed.value = false` so the user is notified when their approved download finishes.
- Computed flags:
  - `canAutoUpdate`: `updateState.value?.mode === 'auto'`
  - `hasAvailableUpdate`: `updateState.value?.status === 'update-available' && Boolean(updateState.value.latestVersion)`
  - `isUpdateDownloading`: `updateState.value?.status === 'downloading'`
  - `isUpdateDownloaded`: `updateState.value?.status === 'downloaded'`
  - `hasUpdateDownloadError`: `updateState.value?.status === 'error' && updateState.value.mode === 'auto' && Boolean(updateState.value.latestVersion)`
  - `showUpdateBanner`: `!updateDismissed.value && (hasAvailableUpdate.value || isUpdateDownloading.value || isUpdateDownloaded.value || hasUpdateDownloadError.value)`
- Actions: `checkForUpdates`, `startUpdateDownload`, `installUpdateNow`, `openUpdateDownload`, `dismissUpdate`, `cleanupUpdateListener`.

- [ ] **Step 4: Update `src/renderer/src/App.vue` banner and `src/renderer/src/components/SettingsModal.vue` version card**

- In `App.vue`:
  - Call `store.cleanupUpdateListener()` in `onUnmounted`.
  - Render `#update-available-banner` when `store.showUpdateBanner` with the exact 5 spec states:
    1. `store.hasAvailableUpdate && store.canAutoUpdate`: `Yeni sürüm mevcut: v{{ store.updateState?.latestVersion }}` + `(mevcut: v{{ store.appVersion }})` + button `#btn-download-update` labeled `Güncelle` (`@click="store.startUpdateDownload()"`) + dismiss `✕`.
    2. `store.isUpdateDownloading`: `v{{ store.updateState?.latestVersion }} indiriliyor... %{{ store.updateState?.downloadPercent ?? 0 }}` + compact urban-chrome progress bar (`div` track + emerald fill bar scaled to `${store.updateState?.downloadPercent ?? 0}%`).
    3. `store.isUpdateDownloaded`: `v{{ store.updateState?.latestVersion }} kurulum için hazır` + button `#btn-install-update` labeled `Yeniden Başlat ve Güncelle` (`@click="store.installUpdateNow()"`) + dismiss `✕`.
    4. `store.hasUpdateDownloadError`: `İndirme başarısız oldu` + button `#btn-retry-update` labeled `Tekrar Dene` (`@click="store.startUpdateDownload()"`) + button `#btn-fallback-download` labeled `Tarayıcıda İndir` (`@click="store.openUpdateDownload()"`) + dismiss `✕`.
    5. `store.hasAvailableUpdate && !store.canAutoUpdate`: `Yeni sürüm mevcut: v{{ store.updateState?.latestVersion }}` + `(mevcut: v{{ store.appVersion }})` + button `#btn-download-update` labeled `İndir` (`@click="store.openUpdateDownload()"`) + dismiss `✕`.
- In `SettingsModal.vue`:
  - Mirror the exact same 5 status messages and action buttons in the "Uygulama Sürümü" card, keeping `SettingsModal` scrollable (`max-h-[calc(100vh-2rem)] overflow-y-auto` preserved) and disabling `#btn-check-updates` while `store.updateChecking || store.isUpdateDownloading`.

- [ ] **Step 5: Run full verification suite**

Run:
- `npm run typecheck`
- `npm test`
- `npm run build`
Expected: All three commands exit 0 with zero errors and all tests passing.

- [ ] **Step 6: Commit**

```bash
git add src/renderer/src/stores/gameStore.ts src/renderer/src/stores/updateStore.test.ts src/renderer/src/App.vue src/renderer/src/components/SettingsModal.vue
git commit -m "feat(ui): add in-app auto-update progress, restart, and retry controls"
```
