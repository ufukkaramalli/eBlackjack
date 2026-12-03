# eBlackjack Release Builds (`build-release.yml`) & Uygulama İçi Güncelleme Bildirimi Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `semantic-release` sonrasında çalışan yeniden kullanılabilir `.github/workflows/build-release.yml` ile imzasız Windows/macOS/Linux kurulum paketlerini GitHub Release Assets'e yüklemek ve Electron uygulaması içine çevrimdışı güvenli GitHub Releases güncelleme bildirimi eklemek.

**Architecture:** CI tarafında `release.yml` sürüm çıkardığında `workflow_call` ile `build-release.yml` tetiklenir; 3 platformlu paralel matrix `electron-builder --publish never` ile paket üretip yalnızca temiz kurulum dosyalarını `gh release upload --clobber` ile yükler. Uygulama tarafında `src/shared/semver.ts` saf SemVer karşılaştırması yapar, `src/main/updater.ts` main process üzerinden GitHub `releases/latest` API'sini 5 sn timeout ile sorgular ve URL'yi repo önekine doğrular; `preload` → `gameStore` → `App.vue` + `SettingsModal.vue` kullanıcıya kapatılabilir bildirim ve manuel kontrol sunar.

**Tech Stack:** GitHub Actions (`workflow_call`, `workflow_dispatch`, `gh` CLI), `electron-builder`, Electron IPC (`ipcMain`, `contextBridge`, `shell.openExternal`), TypeScript, Vue 3, Pinia, Tailwind CSS v4, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-release-builds-and-update-notifier-design.md`

## Global Constraints
- Dağıtım tamamen imzasız (`CSC_IDENTITY_AUTO_DISCOVERY: 'false'`), sıfır yeni npm bağımlılığı.
- `release.yml` → `build-release.yml` bağlantısı `workflow_call` ile kurulmalı; `build-release.yml` ayrıca `workflow_dispatch` ile manuel tag derlemesini desteklemeli.
- `electron-builder` çağrısında `--publish never` kullanılmalı; unpacked klasörler ve debug YAML dosyaları yüklenmemeli.
- `shell.openExternal` yalnızca `https://github.com/ufukkaramalli/eBlackjack/` önekiyle başlayan HTTPS URL'lerini açabilir.
- Renderer CSP (`default-src 'self'`) gevşetilmemeli; tüm ağ çağrıları main process'te yapılmalı ve ağ/timeout hataları sessizce yönetilmeli.
- `npm run typecheck`, `npm run test` ve `npm run build` hatasız geçmeli.

## Review Focus
1. **`workflow_dispatch` ile boş/geçersiz tag:** Manuel çalıştırmada `v` ön eki unutulursa (`1.0.1` vs `v1.0.1`) tag ve `npm version` ayrımı kırılabilir — `build-release.yml` her iki biçimi de temiz normalize etmeli (Task 1).
2. **macOS `arm64` + `x64` dosya çakışması:** `dmg.artifactName` içinde `${arch}` yoksa ikinci mimari ilkinin `.dmg` dosyasını ezer — `electron-builder.yml` `${arch}` içermeli (Task 1).
3. **SemVer pre-release & geçersiz tag:** `v1.2.0-beta.1` veya bozuk `tag_name` geldiğinde stabil `1.2.0` kullanıcısına yanlış güncelleme uyarısı çıkmamalı (Task 2).
4. **URL enjeksiyonu / açık yönlendirme:** Kötü niyetli veya bozuk API yanıtındaki `html_url` asla `shell.openExternal` ile açılmamalı; yalnızca `https://github.com/ufukkaramalli/eBlackjack/` doğrulanmalı (Task 2 & Task 3).
5. **Çevrimdışı başlangıç & yavaş ağ:** İnternet kapalı veya GitHub erişilemezken `init()` oyun akışını bloklamamalı ve kullanıcıya hata pop-up'ı göstermemeli (Task 2 & Task 3).

---

### Task 1: `build-release.yml`, `release.yml`, `electron-builder.yml` & `README.md`

**Files:**
- Create: `.github/workflows/build-release.yml`
- Modify: `.github/workflows/release.yml`
- Modify: `electron-builder.yml`
- Modify: `README.md`
- Test: `src/shared/releaseWorkflow.test.ts`

**Interfaces:**
- Consumes: `package.json` build scripts (`build`, `build:win`, `build:mac`, `build:linux`) ve `electron-builder.yml`
- Produces: Reusable `.github/workflows/build-release.yml` (`workflow_call` inputs: `version`, `tag`; `workflow_dispatch` input: `tag`) ve bunu çağıran `.github/workflows/release.yml`

- [ ] **Step 1: Başarısız olacak workflow/builder sözleşme testini yaz (`src/shared/releaseWorkflow.test.ts`)**

Test assertions:
- `.github/workflows/build-release.yml` mevcut, `workflow_call` ve `workflow_dispatch` tanımlı, `CSC_IDENTITY_AUTO_DISCOVERY: 'false'`, `--publish never`, `gh release upload` ve 3 platform (`windows-latest`, `macos-latest`, `ubuntu-latest`) içeriyor, ham `release/*` glob'u kullanmıyor.
- `.github/workflows/release.yml` `outputs:` (`released`, `version`) ve `uses: ./.github/workflows/build-release.yml` çağrısı içeriyor.
- `electron-builder.yml` içinde `dmg` `artifactName` `${arch}` ve `portable` `artifactName` tanımlı.

- [ ] **Step 2: Testi çalıştır ve FAIL olduğunu doğrula**

Run: `npx vitest run src/shared/releaseWorkflow.test.ts`
Expected: FAIL (`.github/workflows/build-release.yml` henüz yok).

- [ ] **Step 3: `.github/workflows/build-release.yml`, `.github/workflows/release.yml`, `electron-builder.yml` ve `README.md` dosyalarını uygula**

- `build-release.yml`: `tag` girdisinden `v` önekini normalize ederek `TAG=vX.Y.Z` ve `VERSION=X.Y.Z` üret; ilgili tag'i checkout et; `npm ci`; `npm version "$VERSION" --no-git-tag-version --allow-same-version`; `npm run build`; platforma göre `npx electron-builder --win --publish never`, `npx electron-builder --mac --arm64 --x64 --publish never`, `npx electron-builder --linux --publish never`; sadece üretilen kurulum dosyalarını (`*.exe`, `*.dmg`, `*.zip`, `*.AppImage`, `*.deb`) `gh release upload "$TAG" ... --clobber` ile yükle (`shell: bash`, `CSC_IDENTITY_AUTO_DISCOVERY: 'false'`).
- `release.yml`: `release` job'ına `outputs` (`released`, `version`) ekle (`npx semantic-release` sonrası `package.json` değişimini ve release varlığını kontrol ederek yaz); `build-installers` job'ı `needs: release`, `if: needs.release.outputs.released == 'true'`, `uses: ./.github/workflows/build-release.yml`, `permissions: contents: write` ile çağır.
- `electron-builder.yml`: `portable: artifactName: ${name}-${version}-portable.${ext}` ekle ve `dmg.artifactName` değerini `${name}-${version}-${arch}.${ext}` yap.
- `README.md`: Otomatik Release kurulum paketi akışını ve imzasız macOS notunu kısaca ekle.

- [ ] **Step 4: Testi çalıştır ve PASS olduğunu doğrula**

Run: `npx vitest run src/shared/releaseWorkflow.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add .github/workflows/build-release.yml .github/workflows/release.yml electron-builder.yml README.md src/shared/releaseWorkflow.test.ts
git commit -m "ci(release): split reusable unsigned multi-platform build-release workflow"
```

---

### Task 2: SemVer Karşılaştırıcı & Main Process GitHub Releases Güncelleme Denetleyicisi

**Files:**
- Create: `src/shared/semver.ts`
- Create: `src/shared/semver.test.ts`
- Modify: `src/shared/types.ts`
- Create: `src/main/updater.ts`
- Create: `src/main/updater.test.ts`

**Interfaces:**
- Consumes: `src/shared/types.ts` (`UpdateCheckResult`, `BlackjackAPI`)
- Produces:
  - `parseSemver(input: string): { major: number; minor: number; patch: number; prerelease: string | null } | null`
  - `isNewerVersion(latest: string, current: string): boolean`
  - `isAllowedReleaseUrl(url: string): boolean`
  - `checkForGitHubUpdate(currentVersion: string, fetchImpl?: typeof fetch): Promise<UpdateCheckResult>`

- [ ] **Step 1: `src/shared/semver.test.ts` ve `src/main/updater.test.ts` başarısız testlerini yaz**

- `semver.test.ts`: major/minor/patch artışı (`1.1.0 > 1.0.1`, `2.0.0 > 1.9.9`, `1.0.2 > 1.0.1`), `v` ön eki (`v1.2.0`), eşit/eski sürümler (`false`), pre-release (`1.2.0-beta.1` → stabil `1.2.0`'dan yeni değil; stabil `1.2.0` → `1.2.0-beta.1`'den yeni), geçersiz dizgeler (`false`).
- `updater.test.ts`: yeni sürüm algılama (`status: 'update-available'`), güncel sürüm (`status: 'up-to-date'`), draft/prerelease yoksayma, `html_url` izin verilmeyen domaine işaret ediyorsa güvenli varsayılan GitHub Releases URL'sine düşme, `isAllowedReleaseUrl` güvenlik testi (`https://github.com/ufukkaramalli/eBlackjack/...` true; `http://`, başka repo/domain, `javascript:` false), ağ hatası / HTTP 500 / timeout durumlarında fırlatmadan `status: 'error'` dönme.

- [ ] **Step 2: Testleri çalıştır ve FAIL olduğunu doğrula**

Run: `npx vitest run src/shared/semver.test.ts src/main/updater.test.ts`
Expected: FAIL (modüller henüz yok).

- [ ] **Step 3: `src/shared/semver.ts`, `src/shared/types.ts` (`UpdateCheckResult` + `BlackjackAPI` imzaları) ve `src/main/updater.ts` dosyalarını uygula**

- `src/main/updater.ts` içinde 5 sn `AbortSignal.timeout(5000)`, `Accept: application/vnd.github+json`, `User-Agent: eBlackjack/${currentVersion}`, `https://api.github.com/repos/ufukkaramalli/eBlackjack/releases/latest` ve `isAllowedReleaseUrl` kontrolünü uygula.

- [ ] **Step 4: Testleri ve tip kontrolünü çalıştır**

Run: `npm run test`
Expected: PASS (tüm yeni ve mevcut testler geçer).

- [ ] **Step 5: Commit**

```bash
git add src/shared/semver.ts src/shared/semver.test.ts src/shared/types.ts src/main/updater.ts src/main/updater.test.ts
git commit -m "feat(updater): add SemVer comparator and GitHub Releases update checker"
```

---

### Task 3: Electron IPC, Store Entegrasyonu, Masa Üstü Güncelleme Bildirimi ve Ayarlar Kontrolü

**Files:**
- Modify: `src/main/index.ts`
- Modify: `src/preload/index.ts`
- Modify: `src/renderer/src/stores/gameStore.ts`
- Modify: `src/renderer/src/App.vue`
- Modify: `src/renderer/src/components/SettingsModal.vue`

**Interfaces:**
- Consumes: `checkForGitHubUpdate`, `isAllowedReleaseUrl` (`src/main/updater.ts`), `UpdateCheckResult`, `BlackjackAPI` (`src/shared/types.ts`)
- Produces: IPC kanalları (`blackjack:get-app-version`, `blackjack:check-for-updates`, `blackjack:open-external-url`), `gameStore` güncelleme durumu & aksiyonları, `App.vue` kapatılabilir bildirim şeridi ve `SettingsModal.vue` sürüm/kontrol bölümü

- [ ] **Step 1: `src/main/index.ts` ve `src/preload/index.ts` IPC köprüsünü ekle**

- `ipcMain.handle('blackjack:get-app-version', () => app.getVersion())`
- `ipcMain.handle('blackjack:check-for-updates', () => checkForGitHubUpdate(app.getVersion()))`
- `ipcMain.handle('blackjack:open-external-url', async (_event, url: string) => { if (!isAllowedReleaseUrl(url)) return false; await shell.openExternal(url); return true })`
- `src/preload/index.ts` içine `getAppVersion`, `checkForUpdates`, `openExternalUrl` metodlarını ekle.

- [ ] **Step 2: `src/renderer/src/stores/gameStore.ts` içine güncelleme durumunu ve çevrimdışı güvenli başlangıç kontrolünü ekle**

- State: `appVersion`, `updateInfo` (`UpdateCheckResult | null`), `updateChecking`, `updateDismissed`.
- Computed: `hasAvailableUpdate` (`updateInfo?.status === 'update-available' && !!updateInfo.latestVersion && !!updateInfo.releaseUrl`).
- Actions: `checkForUpdates(options?: { resetDismiss?: boolean })`, `dismissUpdate()`, `openUpdateDownload()`.
- `init()` içinde ana akışı bloklamadan `void checkForUpdates()` ve `appVersion` yüklemesi yap.

- [ ] **Step 3: `src/renderer/src/App.vue` ve `src/renderer/src/components/SettingsModal.vue` arayüzünü ekle**

- `App.vue`: `store.hasAvailableUpdate && !store.updateDismissed` iken üst barın hemen altında oyunu kapatmayan şık bir bildirim şeridi (`Yeni sürüm mevcut: vX.Y.Z` + **İndir** butonu + **✕** kapat butonu).
- `SettingsModal.vue`: Alt kısımda mevcut sürüm (`v{{ store.appVersion }}`), güncelleme durumu etiketi ve **"Güncellemeleri Kontrol Et"** (veya güncelleme varsa **"vX.Y.Z İndir"**) butonu.

- [ ] **Step 4: Tam doğrulama çalıştır (`typecheck`, `test`, `build`)**

Run: `npm run typecheck && npm run test && npm run build`
Expected: Tüm komutlar `exit code 0` ile geçer.

- [ ] **Step 5: Commit**

```bash
git add src/main/index.ts src/preload/index.ts src/renderer/src/stores/gameStore.ts src/renderer/src/App.vue src/renderer/src/components/SettingsModal.vue docs/superpowers/specs/2026-12-03-release-builds-and-update-notifier-design.md docs/superpowers/plans/2026-12-03-release-builds-and-update-notifier.md
git commit -m "feat(ui): surface in-app update banner and manual check in Settings"
```
