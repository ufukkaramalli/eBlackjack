import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createDefaultPersistedState, type BlackjackAPI, type UpdateState } from '@shared/types'
import { useGameStore } from './gameStore'

function makeState(overrides: Partial<UpdateState> = {}): UpdateState {
  return {
    mode: 'auto',
    status: 'idle',
    currentVersion: '1.2.0',
    latestVersion: null,
    releaseUrl: null,
    releaseName: null,
    publishedAt: null,
    downloadPercent: null,
    errorMessage: null,
    ...overrides
  }
}

describe('gameStore update flow', () => {
  let listener: ((state: UpdateState) => void) | null = null
  let unsubscribeMock: ReturnType<typeof vi.fn<() => void>>
  let apiMock: BlackjackAPI

  beforeEach(() => {
    setActivePinia(createPinia())
    listener = null
    unsubscribeMock = vi.fn<() => void>()

    const initial = makeState()
    apiMock = {
      loadState: vi.fn(async () => createDefaultPersistedState()),
      saveState: vi.fn(async () => undefined),
      resetState: vi.fn(async () => createDefaultPersistedState()),
      getPlatform: vi.fn(() => 'win32'),
      getAppVersion: vi.fn(async () => '1.2.0'),
      getUpdateState: vi.fn(async () => initial),
      checkForUpdates: vi.fn(async () =>
        makeState({
          status: 'update-available',
          latestVersion: '1.3.0',
          releaseUrl: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0'
        })
      ),
      downloadUpdate: vi.fn(async () =>
        makeState({
          status: 'downloading',
          latestVersion: '1.3.0',
          releaseUrl: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0',
          downloadPercent: 0
        })
      ),
      installUpdate: vi.fn(async () => true),
      onUpdateStateChange: vi.fn((cb: (state: UpdateState) => void) => {
        listener = cb
        return unsubscribeMock
      }),
      openExternalUrl: vi.fn(async () => true)
    }

    vi.stubGlobal('window', { blackjackAPI: apiMock })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('subscribes to live update events and re-opens banner when download finishes', async () => {
    const store = useGameStore()
    await store.init()

    expect(apiMock.onUpdateStateChange).toHaveBeenCalledTimes(1)
    expect(store.hasAvailableUpdate).toBe(true)
    expect(store.canAutoUpdate).toBe(true)

    store.dismissUpdate()
    expect(store.showUpdateBanner).toBe(false)

    listener?.(
      makeState({
        status: 'downloading',
        latestVersion: '1.3.0',
        releaseUrl: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0',
        downloadPercent: 42
      })
    )
    expect(store.isUpdateDownloading).toBe(true)
    expect(store.updateState?.downloadPercent).toBe(42)

    listener?.(
      makeState({
        status: 'downloaded',
        latestVersion: '1.3.0',
        releaseUrl: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0',
        downloadPercent: 100
      })
    )
    expect(store.isUpdateDownloaded).toBe(true)
    expect(store.showUpdateBanner).toBe(true)
  })

  it('invokes downloadUpdate via startUpdateDownload and updates store state', async () => {
    const store = useGameStore()
    await store.init()

    await store.startUpdateDownload()
    expect(apiMock.downloadUpdate).toHaveBeenCalledTimes(1)
    expect(store.isUpdateDownloading).toBe(true)
    expect(store.updateState?.downloadPercent).toBe(0)
  })

  it('invokes installUpdate only when an update has finished downloading', async () => {
    const store = useGameStore()
    await store.init()

    await store.installUpdateNow()
    expect(apiMock.installUpdate).not.toHaveBeenCalled()

    listener?.(
      makeState({
        status: 'downloaded',
        latestVersion: '1.3.0',
        releaseUrl: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0',
        downloadPercent: 100
      })
    )

    await store.installUpdateNow()
    expect(apiMock.installUpdate).toHaveBeenCalledTimes(1)
  })

  it('exposes download error state and keeps banner visible for retry or browser fallback', async () => {
    const store = useGameStore()
    await store.init()

    store.dismissUpdate()
    listener?.(
      makeState({
        mode: 'auto',
        status: 'error',
        latestVersion: '1.3.0',
        releaseUrl: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0',
        errorMessage: 'ETIMEDOUT'
      })
    )

    expect(store.hasUpdateDownloadError).toBe(true)
    expect(store.showUpdateBanner).toBe(true)

    await store.openUpdateDownload()
    expect(apiMock.openExternalUrl).toHaveBeenCalledWith(
      'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0'
    )
  })

  it('calls the unsubscribe function on cleanupUpdateListener', async () => {
    const store = useGameStore()
    await store.init()

    store.cleanupUpdateListener()
    expect(unsubscribeMock).toHaveBeenCalledTimes(1)
  })

  it('does not misclassify a failed re-check as a download error after a prior update-available', async () => {
    const store = useGameStore()
    await store.init()

    store.dismissUpdate()
    expect(store.showUpdateBanner).toBe(false)

    vi.mocked(apiMock.checkForUpdates).mockRejectedValueOnce(new Error('offline'))
    await store.checkForUpdates()

    expect(store.updateState?.status).toBe('error')
    expect(store.updateState?.latestVersion).toBeNull()
    expect(store.hasUpdateDownloadError).toBe(false)
    expect(store.showUpdateBanner).toBe(false)
  })
})
