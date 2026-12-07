import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  app: {
    getPath: () => '/tmp/eblackjack-test'
  }
}))

import { DEFAULT_SETTINGS } from '@shared/types'
import { sanitizeState } from './storage'

describe('storage sanitizeState', () => {
  it('fills default multiplayer settings when migrating legacy persisted state', () => {
    const legacyRaw = {
      bankroll: 1500,
      settings: {
        locale: 'en',
        deckCount: 6,
        theme: 'emerald'
      }
    }

    const sanitized = sanitizeState(legacyRaw)
    expect(sanitized.bankroll).toBe(1500)
    expect(sanitized.settings.multiplayerNickname).toBe('')
    expect(sanitized.settings.multiplayerServerUrl).toBe('ws://localhost:3121')
  })

  it('sanitizes persisted multiplayerNickname and multiplayerServerUrl', () => {
    const sanitized = sanitizeState({
      settings: {
        multiplayerNickname: '  \u0007PlayerWithALongNickname12345  ',
        multiplayerServerUrl: '  wss://bj.example.com/ws  '
      }
    })

    expect(sanitized.settings.multiplayerNickname).toBe('PlayerWithALongNic')
    expect(sanitized.settings.multiplayerServerUrl).toBe('wss://bj.example.com/ws')
  })

  it('falls back cleanly when multiplayerNickname or multiplayerServerUrl are invalid', () => {
    const sanitized = sanitizeState({
      settings: {
        multiplayerNickname: 12345,
        multiplayerServerUrl: 'http://insecure.example.com'
      }
    })

    expect(sanitized.settings.multiplayerNickname).toBe('')
    expect(sanitized.settings.multiplayerServerUrl).toBe(DEFAULT_SETTINGS.multiplayerServerUrl)

    const blankNick = sanitizeState({
      settings: {
        multiplayerNickname: '   ',
        multiplayerServerUrl: 'javascript:alert(1)'
      }
    })
    expect(blankNick.settings.multiplayerNickname).toBe('')
    expect(blankNick.settings.multiplayerServerUrl).toBe(DEFAULT_SETTINGS.multiplayerServerUrl)
  })
})
