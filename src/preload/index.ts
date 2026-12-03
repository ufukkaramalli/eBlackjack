import { contextBridge, ipcRenderer } from 'electron'
import type { BlackjackAPI, PersistedState } from '@shared/types'

const blackjackAPI: BlackjackAPI = {
  loadState: () => ipcRenderer.invoke('blackjack:load-state'),
  saveState: (state: PersistedState) => ipcRenderer.invoke('blackjack:save-state', state),
  resetState: () => ipcRenderer.invoke('blackjack:reset-state'),
  getPlatform: () => process.platform,
  getAppVersion: () => ipcRenderer.invoke('blackjack:get-app-version'),
  checkForUpdates: () => ipcRenderer.invoke('blackjack:check-for-updates'),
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
