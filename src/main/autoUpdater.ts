import { parseSemver } from '@shared/semver'
import type { UpdateCheckResult, UpdateState } from '@shared/types'
import {
  checkForGitHubUpdate,
  DEFAULT_RELEASES_URL,
  GITHUB_OWNER,
  GITHUB_REPO,
  isAllowedReleaseUrl
} from './updater'

export interface RuntimeUpdateEnvironment {
  isPackaged: boolean
  platform: NodeJS.Platform
  env: Record<string, string | undefined>
}

export interface AutoUpdaterUpdateInfo {
  version: string
  releaseName?: string | null
  releaseDate?: string | null
}

export interface AutoUpdaterProgressInfo {
  percent: number
}

export interface AutoUpdaterAdapter {
  autoDownload: boolean
  autoInstallOnAppQuit: boolean
  allowPrerelease: boolean
  on(event: 'checking-for-update', listener: () => void): unknown
  on(event: 'update-available', listener: (info: AutoUpdaterUpdateInfo) => void): unknown
  on(event: 'update-not-available', listener: (info: AutoUpdaterUpdateInfo) => void): unknown
  on(event: 'download-progress', listener: (progress: AutoUpdaterProgressInfo) => void): unknown
  on(event: 'update-downloaded', listener: (info: AutoUpdaterUpdateInfo) => void): unknown
  on(event: 'error', listener: (error: Error) => void): unknown
  checkForUpdates(): Promise<unknown>
  downloadUpdate(): Promise<unknown>
  quitAndInstall(isSilent?: boolean, isForceRunAfter?: boolean): void
}

export interface UpdateController {
  getState(): UpdateState
  subscribe(listener: (state: UpdateState) => void): () => void
  checkForUpdates(): Promise<UpdateState>
  downloadUpdate(): Promise<UpdateState>
  installUpdate(): boolean
}

export function resolveAutoUpdaterAdapter(mod: unknown): AutoUpdaterAdapter | null {
  if (!mod || typeof mod !== 'object') return null
  const record = mod as {
    autoUpdater?: unknown
    default?: { autoUpdater?: unknown }
  }
  const candidate = record.autoUpdater ?? record.default?.autoUpdater
  if (!candidate || typeof candidate !== 'object') return null
  return candidate as AutoUpdaterAdapter
}

export function isAutoUpdateSupported(runtime: RuntimeUpdateEnvironment): boolean {
  if (!runtime.isPackaged) return false

  if (runtime.platform === 'win32') {
    const portableDir = runtime.env.PORTABLE_EXECUTABLE_DIR
    return !portableDir || portableDir.trim() === ''
  }

  if (runtime.platform === 'linux') {
    const appImagePath = runtime.env.APPIMAGE
    return Boolean(appImagePath && appImagePath.trim() !== '')
  }

  return false
}

function normalizeVersion(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  const parsed = parseSemver(trimmed)
  if (parsed) {
    return `${parsed.major}.${parsed.minor}.${parsed.patch}`
  }

  return trimmed.replace(/^v/i, '')
}

function buildSafeReleaseUrl(version: string | null): string {
  if (!version) return DEFAULT_RELEASES_URL
  const candidate = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tag/v${version}`
  return isAllowedReleaseUrl(candidate) ? candidate : DEFAULT_RELEASES_URL
}

function sanitizeExistingReleaseUrl(url: string | null): string {
  return url && isAllowedReleaseUrl(url) ? url : DEFAULT_RELEASES_URL
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

function clampProgressPercent(rawPercent: number): number {
  if (!Number.isFinite(rawPercent)) return 0
  return Math.min(100, Math.max(0, Math.round(rawPercent)))
}

export function createUpdateController(options: {
  currentVersion: string
  canAutoUpdate: boolean
  adapter?: AutoUpdaterAdapter | null
  checkManualUpdate?: (currentVersion: string) => Promise<UpdateCheckResult>
}): UpdateController {
  const adapter = options.canAutoUpdate ? (options.adapter ?? null) : null
  const mode = adapter ? 'auto' : 'manual'
  const checkManualUpdate = options.checkManualUpdate ?? checkForGitHubUpdate
  const listeners = new Set<(state: UpdateState) => void>()

  let state: UpdateState = {
    mode,
    status: 'idle',
    currentVersion: options.currentVersion,
    latestVersion: null,
    releaseUrl: null,
    releaseName: null,
    publishedAt: null,
    downloadPercent: null,
    errorMessage: null
  }

  function getState(): UpdateState {
    return { ...state }
  }

  function setState(next: UpdateState): void {
    state = { ...next }
    const snapshot = getState()
    for (const listener of listeners) {
      listener(snapshot)
    }
  }

  function transitionToError(err: unknown): void {
    const message =
      err instanceof Error && err.message.trim() !== ''
        ? err.message.trim()
        : typeof err === 'string' && err.trim() !== ''
          ? err.trim()
          : 'Güncelleme hatası'

    if (
      state.status === 'error' &&
      state.errorMessage === message &&
      state.downloadPercent === null
    ) {
      return
    }

    setState({
      ...state,
      status: 'error',
      releaseUrl: sanitizeExistingReleaseUrl(state.releaseUrl),
      downloadPercent: null,
      errorMessage: message
    })
  }

  if (adapter) {
    adapter.autoDownload = false
    adapter.autoInstallOnAppQuit = true
    adapter.allowPrerelease = false

    adapter.on('checking-for-update', () => {
      if (
        state.status === 'checking' ||
        state.status === 'downloading' ||
        state.status === 'downloaded'
      ) {
        return
      }
      setState({
        ...state,
        status: 'checking',
        downloadPercent: null,
        errorMessage: null
      })
    })

    adapter.on('update-available', (info) => {
      const latestVersion = normalizeVersion(info?.version)
      const releaseName =
        normalizeOptionalText(info?.releaseName) ?? (latestVersion ? `v${latestVersion}` : null)

      setState({
        ...state,
        status: 'update-available',
        latestVersion,
        releaseUrl: buildSafeReleaseUrl(latestVersion),
        releaseName,
        publishedAt: normalizeOptionalText(info?.releaseDate),
        downloadPercent: null,
        errorMessage: null
      })
    })

    adapter.on('update-not-available', (info) => {
      const latestVersion = normalizeVersion(info?.version) ?? state.currentVersion
      setState({
        ...state,
        status: 'up-to-date',
        latestVersion,
        releaseUrl: DEFAULT_RELEASES_URL,
        releaseName: null,
        publishedAt: null,
        downloadPercent: null,
        errorMessage: null
      })
    })

    adapter.on('download-progress', (progress) => {
      if (state.status === 'downloaded') return
      const percent = clampProgressPercent(progress?.percent ?? 0)
      if (state.status === 'downloading' && state.downloadPercent === percent) {
        return
      }
      setState({
        ...state,
        status: 'downloading',
        downloadPercent: percent,
        errorMessage: null
      })
    })

    adapter.on('update-downloaded', (info) => {
      const latestVersion = normalizeVersion(info?.version) ?? state.latestVersion
      const releaseName = normalizeOptionalText(info?.releaseName) ?? state.releaseName
      const publishedAt = normalizeOptionalText(info?.releaseDate) ?? state.publishedAt

      setState({
        ...state,
        status: 'downloaded',
        latestVersion,
        releaseUrl: latestVersion
          ? buildSafeReleaseUrl(latestVersion)
          : sanitizeExistingReleaseUrl(state.releaseUrl),
        releaseName,
        publishedAt,
        downloadPercent: 100,
        errorMessage: null
      })
    })

    adapter.on('error', (error) => {
      transitionToError(error)
    })
  }

  async function checkForUpdates(): Promise<UpdateState> {
    if (
      state.status === 'checking' ||
      state.status === 'downloading' ||
      state.status === 'downloaded'
    ) {
      return getState()
    }

    setState({
      ...state,
      status: 'checking',
      latestVersion: null,
      releaseUrl: null,
      releaseName: null,
      publishedAt: null,
      downloadPercent: null,
      errorMessage: null
    })

    if (!adapter) {
      try {
        const result = await checkManualUpdate(state.currentVersion)
        const safeUrl = sanitizeExistingReleaseUrl(result.releaseUrl)
        setState({
          mode: 'manual',
          status: result.status,
          currentVersion: result.currentVersion || state.currentVersion,
          latestVersion: result.latestVersion,
          releaseUrl: safeUrl,
          releaseName: result.releaseName,
          publishedAt: result.publishedAt,
          downloadPercent: null,
          errorMessage: result.status === 'error' ? 'Güncelleme sunucusuna ulaşılamadı' : null
        })
      } catch (err) {
        transitionToError(err)
      }
      return getState()
    }

    try {
      await adapter.checkForUpdates()
    } catch (err) {
      transitionToError(err)
    }
    return getState()
  }

  async function downloadUpdate(): Promise<UpdateState> {
    if (!adapter) {
      return getState()
    }

    const canDownload =
      state.status === 'update-available' ||
      (state.status === 'error' && Boolean(state.latestVersion))
    if (!canDownload) {
      return getState()
    }

    setState({
      ...state,
      status: 'downloading',
      downloadPercent: 0,
      errorMessage: null
    })

    try {
      await adapter.downloadUpdate()
    } catch (err) {
      transitionToError(err)
    }

    return getState()
  }

  function installUpdate(): boolean {
    if (!adapter || state.status !== 'downloaded') {
      return false
    }
    adapter.quitAndInstall(false, true)
    return true
  }

  function subscribe(listener: (nextState: UpdateState) => void): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  return {
    getState,
    subscribe,
    checkForUpdates,
    downloadUpdate,
    installUpdate
  }
}
