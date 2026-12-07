// src/shared/multiplayer/protocol.test.ts
import { describe, expect, it } from 'vitest'
import { createDefaultPersistedState } from '../types'
import {
  MAX_CHAT_LENGTH,
  MAX_MP_PAYLOAD_BYTES,
  isValidWsUrl,
  normalizeRoomCode,
  parseClientMessage,
  sanitizeNickname
} from './protocol'

describe('multiplayer wire protocol and validators', () => {
  it('normalizes room codes ignoring case, hyphens, and spaces and strips ambiguous formatting', () => {
    expect(normalizeRoomCode(' e21-7k4a ')).toBe('7K4A')
    expect(normalizeRoomCode('E21-AB9C2D')).toBe('AB9C2D')
    expect(normalizeRoomCode('ab-3c-9x')).toBe('AB3C9X')
  })

  it('validates nicknames and WebSocket URLs strictly', () => {
    expect(sanitizeNickname('   ')).toBeNull()
    expect(sanitizeNickname('  Alice  ')).toBe('Alice')
    expect(sanitizeNickname('A'.repeat(25))).toBe('A'.repeat(18))

    expect(isValidWsUrl('ws://localhost:3121')).toBe(true)
    expect(isValidWsUrl('wss://bj.example.com/ws')).toBe(true)
    expect(isValidWsUrl('http://localhost:3121')).toBe(false)
    expect(isValidWsUrl('javascript:alert(1)')).toBe(false)
    expect(isValidWsUrl('ws://')).toBe(false)
    expect(isValidWsUrl('')).toBe(false)
  })

  it('parses valid ClientMessage frames and rejects oversized or malformed payloads', () => {
    const valid = parseClientMessage(
      JSON.stringify({
        type: 'create_room',
        nickname: 'Host',
        loungeId: 'monte-carlo',
        startingBankroll: 1000,
        maxSeats: 4,
        fillWithAi: true
      })
    )
    expect(valid).toEqual({
      ok: true,
      msg: {
        type: 'create_room',
        nickname: 'Host',
        loungeId: 'monte-carlo',
        startingBankroll: 1000,
        maxSeats: 4,
        fillWithAi: true
      }
    })

    const invalidJson = parseClientMessage('{broken')
    expect(invalidJson.ok).toBe(false)

    const huge = parseClientMessage('x'.repeat(MAX_MP_PAYLOAD_BYTES + 1))
    expect(huge).toMatchObject({ ok: false, code: 'PAYLOAD_TOO_LARGE' })

    // Multi-byte UTF-8 characters exceeding byte limit even when string length <= MAX_MP_PAYLOAD_BYTES
    const multiByteHuge = parseClientMessage('€'.repeat(1500))
    expect(multiByteHuge).toMatchObject({ ok: false, code: 'PAYLOAD_TOO_LARGE' })

    const blankChat = parseClientMessage(JSON.stringify({ type: 'send_chat', text: '   ' }))
    expect(blankChat).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' })
  })

  it('validates every ClientMessage variant and rejects invalid field values', () => {
    expect(
      parseClientMessage(
        JSON.stringify({
          type: 'join_room',
          roomCode: ' e21-ab3c9x ',
          nickname: '  Bob  ',
          sessionToken: 'tok-123'
        })
      )
    ).toEqual({
      ok: true,
      msg: {
        type: 'join_room',
        roomCode: 'AB3C9X',
        nickname: 'Bob',
        sessionToken: 'tok-123'
      }
    })

    expect(parseClientMessage(JSON.stringify({ type: 'leave_room' }))).toEqual({
      ok: true,
      msg: { type: 'leave_room' }
    })

    expect(parseClientMessage(JSON.stringify({ type: 'add_chip', amount: 25 }))).toEqual({
      ok: true,
      msg: { type: 'add_chip', amount: 25 }
    })
    expect(parseClientMessage(JSON.stringify({ type: 'add_chip', amount: 0 }))).toMatchObject({
      ok: false,
      code: 'INVALID_PAYLOAD'
    })
    expect(parseClientMessage(JSON.stringify({ type: 'add_chip', amount: 12.5 }))).toMatchObject({
      ok: false,
      code: 'INVALID_PAYLOAD'
    })

    expect(parseClientMessage(JSON.stringify({ type: 'set_bet', amount: 0 }))).toEqual({
      ok: true,
      msg: { type: 'set_bet', amount: 0 }
    })
    expect(parseClientMessage(JSON.stringify({ type: 'set_bet', amount: -5 }))).toMatchObject({
      ok: false,
      code: 'INVALID_PAYLOAD'
    })

    expect(
      parseClientMessage(
        JSON.stringify({ type: 'set_side_bet', sideBet: 'perfectPairs', action: 'add' })
      )
    ).toEqual({
      ok: true,
      msg: { type: 'set_side_bet', sideBet: 'perfectPairs', action: 'add' }
    })
    expect(
      parseClientMessage(
        JSON.stringify({ type: 'set_side_bet', sideBet: 'invalid', action: 'add' })
      )
    ).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' })

    expect(parseClientMessage(JSON.stringify({ type: 'set_ready', ready: true }))).toEqual({
      ok: true,
      msg: { type: 'set_ready', ready: true }
    })

    expect(
      parseClientMessage(JSON.stringify({ type: 'insurance_decision', take: false }))
    ).toEqual({
      ok: true,
      msg: { type: 'insurance_decision', take: false }
    })

    expect(parseClientMessage(JSON.stringify({ type: 'player_action', action: 'split' }))).toEqual({
      ok: true,
      msg: { type: 'player_action', action: 'split' }
    })
    expect(
      parseClientMessage(JSON.stringify({ type: 'player_action', action: 'surrender' }))
    ).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' })

    expect(parseClientMessage(JSON.stringify({ type: 'rebuy' }))).toEqual({
      ok: true,
      msg: { type: 'rebuy' }
    })

    expect(parseClientMessage(JSON.stringify({ type: 'send_emote', emote: 'fire' }))).toEqual({
      ok: true,
      msg: { type: 'send_emote', emote: 'fire' }
    })
    expect(
      parseClientMessage(JSON.stringify({ type: 'send_emote', emote: 'unknown' }))
    ).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' })

    expect(parseClientMessage(JSON.stringify({ type: 'send_chat', text: '  Nice hand!  ' }))).toEqual({
      ok: true,
      msg: { type: 'send_chat', text: 'Nice hand!' }
    })
    expect(
      parseClientMessage(
        JSON.stringify({ type: 'send_chat', text: 'a'.repeat(MAX_CHAT_LENGTH + 1) })
      )
    ).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' })

    expect(parseClientMessage(JSON.stringify({ type: 'ping', clientTime: 123456 }))).toEqual({
      ok: true,
      msg: { type: 'ping', clientTime: 123456 }
    })

    expect(
      parseClientMessage(
        JSON.stringify({
          type: 'create_room',
          nickname: 'Host',
          loungeId: 'unknown',
          startingBankroll: 1000,
          maxSeats: 4,
          fillWithAi: false
        })
      )
    ).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' })

    expect(
      parseClientMessage(
        JSON.stringify({
          type: 'create_room',
          nickname: 'Host',
          loungeId: 'lounge',
          startingBankroll: 999,
          maxSeats: 4,
          fillWithAi: false
        })
      )
    ).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' })

    expect(
      parseClientMessage(
        JSON.stringify({
          type: 'create_room',
          nickname: 'Host',
          loungeId: 'lounge',
          startingBankroll: 1000,
          maxSeats: 6,
          fillWithAi: false
        })
      )
    ).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' })
  })

  it('includes default multiplayer settings in createDefaultPersistedState()', () => {
    const state = createDefaultPersistedState()
    expect(state.settings.multiplayerNickname).toBe('')
    expect(state.settings.multiplayerServerUrl).toBe('ws://localhost:3121')
    expect(isValidWsUrl(state.settings.multiplayerServerUrl)).toBe(true)
  })
})
