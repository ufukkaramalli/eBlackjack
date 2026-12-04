import { app, BrowserWindow, ipcMain, nativeImage, shell } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'
import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import type { PersistedState } from '@shared/types'
import { loadPersistedState, resetPersistedState, savePersistedState } from './storage'
import { isAllowedReleaseUrl } from './updater'
import {
  createUpdateController,
  isAutoUpdateSupported,
  resolveAutoUpdaterAdapter,
  type AutoUpdaterAdapter
} from './autoUpdater'

async function loadAutoUpdaterAdapter(): Promise<AutoUpdaterAdapter | null> {
  try {
    const mod = await import('electron-updater')
    return resolveAutoUpdaterAdapter(mod)
  } catch {
    return null
  }
}

function resolveAppIconPath(): string | undefined {
  const candidates = [
    join(__dirname, '../../resources/icon.png'),
    join(process.resourcesPath, 'app.asar.unpacked/resources/icon.png'),
    join(process.resourcesPath, 'resources/icon.png')
  ]
  return candidates.find((p) => existsSync(p))
}

function createWindow(): void {
  const iconPath = resolveAppIconPath()
  const iconImage = iconPath ? nativeImage.createFromPath(iconPath) : undefined

  const mainWindow = new BrowserWindow({
    width: 1220,
    height: 820,
    minWidth: 940,
    minHeight: 680,
    show: false,
    title: 'eBlackjack',
    icon: iconImage,
    backgroundColor: '#0b2218',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.setName('eBlackjack')

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.ufukkaramalli.eblackjack')

  if (process.platform === 'darwin' && app.dock) {
    const iconPath = resolveAppIconPath()
    if (iconPath) {
      app.dock.setIcon(nativeImage.createFromPath(iconPath))
    }
  }

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  const canAutoUpdate = isAutoUpdateSupported({
    isPackaged: app.isPackaged,
    platform: process.platform,
    env: process.env
  })
  const adapter = canAutoUpdate ? await loadAutoUpdaterAdapter() : null
  const updateController = createUpdateController({
    currentVersion: app.getVersion(),
    canAutoUpdate,
    adapter
  })

  updateController.subscribe((state) => {
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.webContents.send('blackjack:update-state', state)
      }
    }
  })

  ipcMain.handle('blackjack:load-state', () => loadPersistedState())
  ipcMain.handle('blackjack:save-state', (_event, state: PersistedState) =>
    savePersistedState(state)
  )
  ipcMain.handle('blackjack:reset-state', () => resetPersistedState())
  ipcMain.handle('blackjack:get-app-version', () => app.getVersion())
  ipcMain.handle('blackjack:get-update-state', () => updateController.getState())
  ipcMain.handle('blackjack:check-for-updates', () => updateController.checkForUpdates())
  ipcMain.handle('blackjack:download-update', () => updateController.downloadUpdate())
  ipcMain.handle('blackjack:install-update', () => updateController.installUpdate())
  ipcMain.handle('blackjack:open-external-url', async (_event, url: unknown) => {
    if (typeof url !== 'string' || !isAllowedReleaseUrl(url)) return false
    await shell.openExternal(url)
    return true
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
