import { EventEmitter } from 'node:events'
import { describe, expect, it, vi } from 'vitest'
import type { UpdateCheckResult, UpdateState } from '@shared/types'
import { DEFAULT_RELEASES_URL } from './updater'
import {
  createUpdateController,
  isAutoUpdateSupported,
  resolveAutoUpdaterAdapter,
  type AutoUpdaterAdapter,
  type AutoUpdaterProgressInfo,
  type AutoUpdaterUpdateInfo
} from './autoUpdater'

class FakeAutoUpdaterAdapter extends EventEmitter implements AutoUpdaterAdapter {
  autoDownload = true
  autoInstallOnAppQuit = false
  allowPrerelease = true

  checkForUpdates = vi.fn<() => Promise<unknown>>(async () => undefined)
  downloadUpdate = vi.fn<() => Promise<unknown>>(async () => undefined)
  quitAndInstall = vi.fn<(isSilent?: boolean, isForceRunAfter?: boolean) => void>()

  emitChecking(): void {
    this.emit('checking-for-update')
  }

  emitUpdateAvailable(info: AutoUpdaterUpdateInfo): void {
    this.emit('update-available', info)
  }

  emitUpdateNotAvailable(info: AutoUpdaterUpdateInfo): void {
    this.emit('update-not-available', info)
  }

  emitProgress(progress: AutoUpdaterProgressInfo): void {
    this.emit('download-progress', progress)
  }

  emitDownloaded(info: AutoUpdaterUpdateInfo): void {
    this.emit('update-downloaded', info)
  }

  emitError(err: Error): void {
    this.emit('error', err)
  }
}

describe('isAutoUpdateSupported', () => {
  it('supports packaged Windows NSIS and packaged Linux AppImage only', () => {
    expect(isAutoUpdateSupported({ isPackaged: true, platform: 'win32', env: {} })).toBe(true)
    expect(
      isAutoUpdateSupported({
        isPackaged: true,
        platform: 'win32',
        env: { PORTABLE_EXECUTABLE_DIR: 'C:\\Portable\\eBlackjack' }
      })
    ).toBe(false)

    expect(
      isAutoUpdateSupported({
        isPackaged: true,
        platform: 'linux',
        env: { APPIMAGE: '/home/user/eBlackjack.AppImage' }
      })
    ).toBe(true)
    expect(isAutoUpdateSupported({ isPackaged: true, platform: 'linux', env: {} })).toBe(false)

    expect(isAutoUpdateSupported({ isPackaged: true, platform: 'darwin', env: {} })).toBe(false)
    expect(isAutoUpdateSupported({ isPackaged: false, platform: 'win32', env: {} })).toBe(false)
    expect(
      isAutoUpdateSupported({
        isPackaged: false,
        platform: 'linux',
        env: { APPIMAGE: '/home/user/eBlackjack.AppImage' }
      })
    ).toBe(false)
  })
})

describe('createUpdateController', () => {
  it('falls back to manual mode when auto-update is unsupported or adapter is missing', async () => {
    const manualResult: UpdateCheckResult = {
      status: 'update-available',
      currentVersion: '1.2.0',
      latestVersion: '1.3.0',
      releaseUrl: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0',
      releaseName: 'v1.3.0',
      publishedAt: '2026-12-05T10:00:00Z'
    }
    const checkManualUpdate = vi.fn(async () => manualResult)
    const controller = createUpdateController({
      currentVersion: '1.2.0',
      canAutoUpdate: false,
      checkManualUpdate
    })

    const observed: UpdateState[] = []
    controller.subscribe((s) => observed.push(s))

    const result = await controller.checkForUpdates()
    expect(checkManualUpdate).toHaveBeenCalledWith('1.2.0')
    expect(observed.map((s) => s.status)).toEqual(['checking', 'update-available'])
    expect(result).toEqual({
      mode: 'manual',
      status: 'update-available',
      currentVersion: '1.2.0',
      latestVersion: '1.3.0',
      releaseUrl: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0',
      releaseName: 'v1.3.0',
      publishedAt: '2026-12-05T10:00:00Z',
      downloadPercent: null,
      errorMessage: null
    })

    // downloadUpdate & installUpdate are safe no-ops in manual mode
    expect(await controller.downloadUpdate()).toEqual(result)
    expect(controller.installUpdate()).toBe(false)

    // Missing adapter with canAutoUpdate: true also degrades cleanly to manual mode
    const noAdapterController = createUpdateController({
      currentVersion: '1.2.0',
      canAutoUpdate: true,
      adapter: null,
      checkManualUpdate
    })
    expect(noAdapterController.getState().mode).toBe('manual')
  })

  it('configures adapter flags for user-approved downloads', () => {
    const adapter = new FakeAutoUpdaterAdapter()
    createUpdateController({
      currentVersion: '1.2.0',
      canAutoUpdate: true,
      adapter
    })

    expect(adapter.autoDownload).toBe(false)
    expect(adapter.autoInstallOnAppQuit).toBe(true)
    expect(adapter.allowPrerelease).toBe(false)
  })

  it('handles full auto lifecycle: check -> available -> clamped/deduped progress -> downloaded -> install', async () => {
    const adapter = new FakeAutoUpdaterAdapter()
    adapter.checkForUpdates.mockImplementation(async () => {
      adapter.emitChecking()
      adapter.emitUpdateAvailable({
        version: 'v1.3.0',
        releaseName: 'eBlackjack 1.3.0',
        releaseDate: '2026-12-05T10:00:00Z'
      })
    })
    adapter.downloadUpdate.mockImplementation(async () => {
      adapter.emitProgress({ percent: -5 })
      adapter.emitProgress({ percent: 42.3 })
      adapter.emitProgress({ percent: 42.4 })
      adapter.emitProgress({ percent: 103.8 })
      adapter.emitDownloaded({
        version: '1.3.0',
        releaseName: 'eBlackjack 1.3.0',
        releaseDate: '2026-12-05T10:00:00Z'
      })
    })

    const controller = createUpdateController({
      currentVersion: '1.2.0',
      canAutoUpdate: true,
      adapter
    })

    const emitted: UpdateState[] = []
    controller.subscribe((s) => emitted.push(s))

    const checked = await controller.checkForUpdates()
    expect(checked.status).toBe('update-available')
    expect(checked.latestVersion).toBe('1.3.0')
    expect(checked.releaseUrl).toBe('https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0')

    const downloaded = await controller.downloadUpdate()
    expect(downloaded.status).toBe('downloaded')
    expect(downloaded.downloadPercent).toBe(100)

    const progressEmits = emitted
      .filter((s) => s.status === 'downloading')
      .map((s) => s.downloadPercent)
    // Initial 0% on downloadUpdate start, then clamped/deduped 42% and 100% (-5 rounds to 0, deduped with initial 0; 42.4 rounds to 42, deduped)
    expect(progressEmits).toEqual([0, 42, 100])

    expect(controller.installUpdate()).toBe(true)
    expect(adapter.quitAndInstall).toHaveBeenCalledWith(false, true)
  })

  it('ignores checkForUpdates while downloading or downloaded', async () => {
    const adapter = new FakeAutoUpdaterAdapter()
    adapter.checkForUpdates.mockImplementation(async () => {
      adapter.emitUpdateAvailable({ version: '1.3.0' })
    })

    let resolveDownload!: () => void
    adapter.downloadUpdate.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveDownload = resolve
        })
    )

    const controller = createUpdateController({
      currentVersion: '1.2.0',
      canAutoUpdate: true,
      adapter
    })

    await controller.checkForUpdates()
    const downloadPromise = controller.downloadUpdate()
    adapter.emitProgress({ percent: 55 })

    const duringDownload = await controller.checkForUpdates()
    expect(duringDownload.status).toBe('downloading')
    expect(duringDownload.downloadPercent).toBe(55)
    expect(adapter.checkForUpdates).toHaveBeenCalledTimes(1)

    adapter.emitDownloaded({ version: '1.3.0' })
    resolveDownload()
    await downloadPromise

    const afterDownload = await controller.checkForUpdates()
    expect(afterDownload.status).toBe('downloaded')
    expect(adapter.checkForUpdates).toHaveBeenCalledTimes(1)
  })

  it('guards duplicate downloadUpdate and premature installUpdate calls', async () => {
    const adapter = new FakeAutoUpdaterAdapter()
    adapter.checkForUpdates.mockImplementationOnce(async () => {
      adapter.emitUpdateNotAvailable({ version: '1.2.0' })
    })

    const controller = createUpdateController({
      currentVersion: '1.2.0',
      canAutoUpdate: true,
      adapter
    })

    // Cannot download or install before an update is available
    await controller.checkForUpdates()
    expect(controller.getState().status).toBe('up-to-date')
    await controller.downloadUpdate()
    expect(adapter.downloadUpdate).not.toHaveBeenCalled()
    expect(controller.installUpdate()).toBe(false)
    expect(adapter.quitAndInstall).not.toHaveBeenCalled()

    // Make update available
    adapter.checkForUpdates.mockImplementationOnce(async () => {
      adapter.emitUpdateAvailable({ version: '1.3.0' })
    })
    await controller.checkForUpdates()

    let resolveDownload!: () => void
    adapter.downloadUpdate.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveDownload = resolve
        })
    )
    const p1 = controller.downloadUpdate()
    // Duplicate call while downloading must be a no-op
    await controller.downloadUpdate()
    expect(adapter.downloadUpdate).toHaveBeenCalledTimes(1)
    expect(controller.installUpdate()).toBe(false)

    adapter.emitDownloaded({ version: '1.3.0' })
    resolveDownload()
    await p1

    // Duplicate call after downloaded must be a no-op
    await controller.downloadUpdate()
    expect(adapter.downloadUpdate).toHaveBeenCalledTimes(1)
  })

  it('preserves latestVersion and safe releaseUrl on mid-download error and allows retry', async () => {
    const adapter = new FakeAutoUpdaterAdapter()
    adapter.checkForUpdates.mockImplementation(async () => {
      adapter.emitUpdateAvailable({ version: '1.3.0' })
    })
    adapter.downloadUpdate
      .mockImplementationOnce(async () => {
        adapter.emitProgress({ percent: 30 })
        adapter.emitError(new Error('ETIMEDOUT'))
        throw new Error('ETIMEDOUT')
      })
      .mockImplementationOnce(async () => {
        adapter.emitProgress({ percent: 100 })
        adapter.emitDownloaded({ version: '1.3.0' })
      })

    const controller = createUpdateController({
      currentVersion: '1.2.0',
      canAutoUpdate: true,
      adapter
    })

    await controller.checkForUpdates()
    const failed = await controller.downloadUpdate()
    expect(failed.status).toBe('error')
    expect(failed.latestVersion).toBe('1.3.0')
    expect(failed.releaseUrl).toBe('https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.3.0')
    expect(failed.downloadPercent).toBeNull()
    expect(failed.errorMessage).toBe('ETIMEDOUT')

    // Retry succeeds
    const retried = await controller.downloadUpdate()
    expect(retried.status).toBe('downloaded')
    expect(retried.downloadPercent).toBe(100)
    expect(retried.errorMessage).toBeNull()

    // Error event before any releaseUrl was set still produces DEFAULT_RELEASES_URL
    const adapter2 = new FakeAutoUpdaterAdapter()
    adapter2.checkForUpdates.mockRejectedValueOnce(new Error('offline'))
    const controller2 = createUpdateController({
      currentVersion: '1.2.0',
      canAutoUpdate: true,
      adapter: adapter2
    })
    const errState = await controller2.checkForUpdates()
    expect(errState.status).toBe('error')
    expect(errState.releaseUrl).toBe(DEFAULT_RELEASES_URL)
  })

  it('clears prior latestVersion when a subsequent checkForUpdates fails so it is not treated as a download error', async () => {
    const adapter = new FakeAutoUpdaterAdapter()
    adapter.checkForUpdates
      .mockImplementationOnce(async () => {
        adapter.emitUpdateAvailable({ version: '1.3.0', releaseName: 'v1.3.0' })
      })
      .mockImplementationOnce(async () => {
        adapter.emitError(new Error('offline'))
        throw new Error('offline')
      })

    const controller = createUpdateController({
      currentVersion: '1.2.0',
      canAutoUpdate: true,
      adapter
    })

    const first = await controller.checkForUpdates()
    expect(first.status).toBe('update-available')
    expect(first.latestVersion).toBe('1.3.0')

    const second = await controller.checkForUpdates()
    expect(second.status).toBe('error')
    expect(second.latestVersion).toBeNull()
    expect(second.releaseName).toBeNull()
    expect(second.publishedAt).toBeNull()
    expect(second.releaseUrl).toBe(DEFAULT_RELEASES_URL)
  })
})

describe('resolveAutoUpdaterAdapter', () => {
  it('resolves autoUpdater from both named ESM exports and CJS default namespace with getter', async () => {
    const fakeAdapter = new FakeAutoUpdaterAdapter()
    expect(resolveAutoUpdaterAdapter({ autoUpdater: fakeAdapter })).toBe(fakeAdapter)

    const cjsExports = {}
    Object.defineProperty(cjsExports, 'autoUpdater', {
      enumerable: true,
      get: () => fakeAdapter
    })
    expect(resolveAutoUpdaterAdapter({ default: cjsExports })).toBe(fakeAdapter)
    expect(resolveAutoUpdaterAdapter(null)).toBeNull()

    // Confirm real electron-updater exposes autoUpdater on default via Object.defineProperty
    const realMod = (await import('electron-updater')) as {
      autoUpdater?: unknown
      default?: Record<string, unknown>
    }
    const target = realMod.default ?? realMod
    const descriptor = Object.getOwnPropertyDescriptor(target, 'autoUpdater')
    expect(typeof descriptor?.get).toBe('function')
  })
})
