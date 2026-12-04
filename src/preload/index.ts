import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { BlackjackAPI, PersistedState, UpdateState } from '@shared/types'

const blackjackAPI: BlackjackAPI = {
  loadState: () => ipcRenderer.invoke('blackjack:load-state'),
  saveState: (state: PersistedState) => ipcRenderer.invoke('blackjack:save-state', state),
  resetState: () => ipcRenderer.invoke('blackjack:reset-state'),
  getPlatform: () => process.platform,
  getAppVersion: () => ipcRenderer.invoke('blackjack:get-app-version'),
  checkForUpdates: () => ipcRenderer.invoke('blackjack:check-for-updates'),
  getUpdateState: () => ipcRenderer.invoke('blackjack:get-update-state'),
  downloadUpdate: () => ipcRenderer.invoke('blackjack:download-update'),
  installUpdate: () => ipcRenderer.invoke('blackjack:install-update'),
  onUpdateStateChange: (listener: (state: UpdateState) => void) => {
    const wrapped = (_event: IpcRendererEvent, state: UpdateState): void => {
      listener(state)
    }
    ipcRenderer.on('blackjack:update-state', wrapped)
    return () => {
      ipcRenderer.removeListener('blackjack:update-state', wrapped)
    }
  },
  openExternalUrl: (url: string) => ipcRenderer.invoke('blackjack:open-external-url', url)
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('blackjackAPI', blackjackAPI)
  } catch (error) {
    console.error('Failed to expose blackjackAPI:', error)
  }
} else {
  // Fallback when contextIsolation is disabled
  ;(window as unknown as { blackjackAPI: BlackjackAPI }).blackjackAPI = blackjackAPI
}
