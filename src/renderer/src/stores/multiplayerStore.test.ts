import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { soundManager } from '@renderer/audio/sound'
import { MultiplayerClient, type WebSocketLike } from '@renderer/net/multiplayerClient'
import { t } from '@shared/i18n'
import type {
  ClientMessage,
  PublicPlayerHand,
  PublicPlayerSeat,
  PublicRoomSnapshot,
  ServerMessage
} from '@shared/multiplayer/protocol'
import type { Card, Rank, Suit } from '@shared/types'
import { useGameStore } from './gameStore'
import { useMultiplayerStore } from './multiplayerStore'

function makeCard(id: string, rank: Rank, suit: Suit = 'spades', faceUp = true): Card {
  return { id, rank, suit, faceUp }
}

function makeHand(overrides: Partial<PublicPlayerHand> = {}): PublicPlayerHand {
  return {
    id: 'h1',
    cards: [makeCard('c1', '10'), makeCard('c2', '6')],
    bet: 100,
    isSplit: false,
    isDoubled: false,
    isStood: false,
    isSplitAces: false,
    outcome: 'pending',
    payout: 0,
    ...overrides
  }
}

function makeSeat(overrides: Partial<PublicPlayerSeat> = {}): PublicPlayerSeat {
  return {
    seatId: 's0',
    seatIndex: 0,
    nickname: 'Player',
    connected: true,
    bankroll: 5000,
    rebuys: 0,
    netProfit: 0,
    stagedBet: 0,
    stagedSideBets: { perfectPairs: 0, twentyOnePlusThree: 0 },
    sideBetResults: [],
    hands: [],
    insuranceBet: 0,
    insuranceOutcome: 'none',
    insuranceDecided: false,
    ready: false,
    status: 'active',
    ...overrides
  }
}

function makeSnapshot(overrides: Partial<PublicRoomSnapshot> = {}): PublicRoomSnapshot {
  return {
    roomCode: '7K4A9B',
    hostSeatId: 's0',
    loungeId: 'lounge',
    startingBankroll: 1000,
    maxSeats: 4,
    fillWithAi: false,
    phase: 'betting',
    phaseDeadlineMs: null,
    serverNowMs: 1000,
    shoeRemaining: 312,
    shoeSize: 312,
    reshuffledThisRound: false,
    activeTurnSeatId: null,
    activeHandIndex: 0,
    dealerCards: [],
    seats: [makeSeat()],
    aiSeats: [],
    chat: [],
    scoreboard: [
      {
        seatId: 's0',
        nickname: 'Player',
        bankroll: 5000,
        rebuys: 0,
        netProfit: 0,
        connected: true
      }
    ],
    ...overrides
  }
}

class MockWebSocket {
  static instances: MockWebSocket[] = []
  static reset(): void {
    MockWebSocket.instances = []
  }

  public readyState = 0 // CONNECTING
  public sent: string[] = []
  public closedWith: { code?: number; reason?: string } | null = null
  public onopen: ((ev: unknown) => void) | null = null
  public onmessage: ((ev: { data: string }) => void) | null = null
  public onerror: ((ev: unknown) => void) | null = null
  public onclose: ((ev: { code: number; reason: string; wasClean: boolean }) => void) | null = null

  constructor(public readonly url: string) {
    MockWebSocket.instances.push(this)
  }

  send(data: string): void {
    this.sent.push(data)
  }

  close(code = 1000, reason = ''): void {
    this.closedWith = { code, reason }
    this.readyState = 3 // CLOSED
    this.onclose?.({ code, reason, wasClean: code === 1000 })
  }

  triggerOpen(): void {
    this.readyState = 1 // OPEN
    this.onopen?.({})
  }

  triggerMessage(msg: ServerMessage): void {
    this.onmessage?.({ data: JSON.stringify(msg) })
  }

  triggerError(): void {
    this.onerror?.(new Error('socket error'))
  }

  triggerUnexpectedClose(code = 1006, reason = 'drop'): void {
    this.readyState = 3 // CLOSED
    this.onclose?.({ code, reason, wasClean: false })
  }

  parsedSent(): ClientMessage[] {
    return this.sent.map((raw) => JSON.parse(raw) as ClientMessage)
  }
}

describe('multiplayerStore state isolation and live events', () => {
  beforeEach(() => {
    MockWebSocket.reset()
    setActivePinia(createPinia())
    vi.stubGlobal('window', {})
    vi.stubGlobal('WebSocket', MockWebSocket)
  })

  afterEach(() => {
    const mp = useMultiplayerStore()
    mp.$resetSession()
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('keeps solo gameStore bankroll and stats completely isolated on room updates and rebuy', async () => {
    const game = useGameStore()
    await game.init()
    const soloBankrollBefore = game.round.bankroll

    const mp = useMultiplayerStore()
    mp.applyServerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-1',
      serverTime: 1000,
      snapshot: makeSnapshot({
        loungeId: 'monte-carlo',
        startingBankroll: 2500,
        seats: [makeSeat({ bankroll: 5000, rebuys: 1 })],
        scoreboard: [
          {
            seatId: 's0',
            nickname: 'Player',
            bankroll: 5000,
            rebuys: 1,
            netProfit: 0,
            connected: true
          }
        ]
      })
    })

    expect(mp.inRoom).toBe(true)
    expect(mp.localSeat?.bankroll).toBe(5000)
    expect(game.round.bankroll).toBe(soloBankrollBefore)
    expect(game.stats.roundsPlayed).toBe(0)

    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 1500,
      snapshot: makeSnapshot({
        loungeId: 'monte-carlo',
        startingBankroll: 2500,
        seats: [makeSeat({ bankroll: 7500, rebuys: 2 })]
      })
    })

    expect(mp.localSeat?.bankroll).toBe(7500)
    expect(game.round.bankroll).toBe(soloBankrollBefore)
    expect(game.stats.roundsPlayed).toBe(0)
  })

  it('plays friend sound events and stores temporary emote bubbles per seat', () => {
    const knockSpy = vi.spyOn(soundManager, 'playTableKnock')
    const cardSpy = vi.spyOn(soundManager, 'playCard')
    const chipSpy = vi.spyOn(soundManager, 'playChip')
    const flipSpy = vi.spyOn(soundManager, 'playFlip')
    const shuffleSpy = vi.spyOn(soundManager, 'playShuffle')
    const bjSpy = vi.spyOn(soundManager, 'playBlackjack')

    const mp = useMultiplayerStore()
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 2000,
      snapshot: makeSnapshot({
        maxSeats: 3,
        phase: 'player-turns',
        phaseDeadlineMs: 27000,
        serverNowMs: 2000,
        shoeRemaining: 300,
        activeTurnSeatId: 's1',
        seats: []
      }),
      events: [
        { id: 'ev1', kind: 'sound', seatId: 's1', sound: 'knock' },
        { id: 'ev2', kind: 'emote', seatId: 's1', emote: 'fire' },
        { id: 'ev3', kind: 'sound', seatId: 's1', sound: 'card' },
        { id: 'ev4', kind: 'sound', seatId: 's1', sound: 'chip' },
        { id: 'ev5', kind: 'sound', sound: 'flip' },
        { id: 'ev6', kind: 'sound', sound: 'shuffle' },
        { id: 'ev7', kind: 'sound', seatId: 's1', sound: 'blackjack' }
      ]
    })

    expect(knockSpy).toHaveBeenCalledTimes(1)
    expect(cardSpy).toHaveBeenCalledTimes(1)
    expect(chipSpy).toHaveBeenCalledTimes(1)
    expect(flipSpy).toHaveBeenCalledTimes(1)
    expect(shuffleSpy).toHaveBeenCalledTimes(1)
    expect(bjSpy).toHaveBeenCalledTimes(1)
    expect(mp.activeEmotesBySeat['s1']).toBe('fire')
  })

  it('expires emote bubbles after 2.4s and resets timer when replaced for same seat', () => {
    vi.useFakeTimers()
    const mp = useMultiplayerStore()

    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 1000,
      snapshot: makeSnapshot(),
      events: [{ id: 'e1', kind: 'emote', seatId: 's1', emote: 'clap' }]
    })
    expect(mp.activeEmotesBySeat['s1']).toBe('clap')

    vi.advanceTimersByTime(1000)
    expect(mp.activeEmotesBySeat['s1']).toBe('clap')

    // Replace emote on s1 at t=1000ms -> should now expire at t=3400ms
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 2000,
      snapshot: makeSnapshot(),
      events: [{ id: 'e2', kind: 'emote', seatId: 's1', emote: 'shock' }]
    })
    expect(mp.activeEmotesBySeat['s1']).toBe('shock')

    vi.advanceTimersByTime(1500) // t=2500ms (past original 2400ms)
    expect(mp.activeEmotesBySeat['s1']).toBe('shock')

    vi.advanceTimersByTime(900) // t=3400ms
    expect(mp.activeEmotesBySeat['s1']).toBeUndefined()
  })

  it('counts unread chat messages only from other seats when drawer is closed and resets on open', () => {
    const mp = useMultiplayerStore()
    mp.applyServerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-1',
      serverTime: 1000,
      snapshot: makeSnapshot({
        chat: [
          { id: 'old-1', seatId: 's1', nickname: 'Bob', text: 'History', timestamp: 500 }
        ]
      })
    })

    // Historical messages present on initial join should not show as unread
    expect(mp.unreadChatCount).toBe(0)

    // Own message + friend's message arrive while drawer is closed
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 2000,
      snapshot: makeSnapshot({
        chat: [
          { id: 'old-1', seatId: 's1', nickname: 'Bob', text: 'History', timestamp: 500 },
          { id: 'c1', seatId: 's0', nickname: 'Player', text: 'Gl!', timestamp: 1500 },
          { id: 'c2', seatId: 's1', nickname: 'Bob', text: 'Nice hand', timestamp: 1800 }
        ]
      })
    })
    expect(mp.unreadChatCount).toBe(1)

    // Duplicate room_state with same chat IDs must not double-count
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 2500,
      snapshot: makeSnapshot({
        chat: [
          { id: 'old-1', seatId: 's1', nickname: 'Bob', text: 'History', timestamp: 500 },
          { id: 'c1', seatId: 's0', nickname: 'Player', text: 'Gl!', timestamp: 1500 },
          { id: 'c2', seatId: 's1', nickname: 'Bob', text: 'Nice hand', timestamp: 1800 }
        ]
      })
    })
    expect(mp.unreadChatCount).toBe(1)

    // Opening chat resets unread count and keeps it 0 for incoming messages while open
    mp.setChatOpen(true)
    expect(mp.chatOpen).toBe(true)
    expect(mp.unreadChatCount).toBe(0)

    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 3000,
      snapshot: makeSnapshot({
        chat: [
          { id: 'c2', seatId: 's1', nickname: 'Bob', text: 'Nice hand', timestamp: 1800 },
          { id: 'c3', seatId: 's1', nickname: 'Bob', text: 'Hit it!', timestamp: 2900 }
        ]
      })
    })
    expect(mp.unreadChatCount).toBe(0)
  })

  it('syncs countdown timer against server clock offset and clears when deadline is null', () => {
    vi.useFakeTimers()
    vi.setSystemTime(50_000)

    const mp = useMultiplayerStore()
    mp.applyServerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-1',
      serverTime: 2000,
      snapshot: makeSnapshot({
        phase: 'player-turns',
        phaseDeadlineMs: 27000,
        serverNowMs: 2000,
        activeTurnSeatId: 's0',
        seats: [makeSeat({ hands: [makeHand()] })]
      })
    })

    expect(mp.timeLeftSec).toBe(25)

    vi.advanceTimersByTime(3000)
    expect(mp.timeLeftSec).toBe(22)

    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 6000,
      snapshot: makeSnapshot({
        phase: 'dealer-turn',
        phaseDeadlineMs: null,
        serverNowMs: 6000
      })
    })
    expect(mp.timeLeftSec).toBeNull()
  })

  it('computes canAct, allowDouble, allowSplit (2-hand cap), allowInsurance, canBet, canDeal, and canRebuy', () => {
    const mp = useMultiplayerStore()

    // Betting phase with sub-minBet staged bet vs valid bet
    mp.applyServerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-1',
      serverTime: 1000,
      snapshot: makeSnapshot({
        loungeId: 'monte-carlo', // minBet: 25
        phase: 'betting',
        seats: [
          makeSeat({ seatId: 's0', bankroll: 20, stagedBet: 10 }),
          makeSeat({ seatId: 's1', seatIndex: 1, nickname: 'Friend' })
        ]
      })
    })

    expect(mp.isHost).toBe(true)
    expect(mp.otherSeats).toHaveLength(1)
    expect(mp.activeLounge.id).toBe('monte-carlo')
    expect(mp.canBet).toBe(true)
    expect(mp.canDeal).toBe(false) // stagedBet=10 < minBet=25
    expect(mp.canRebuy).toBe(true) // bankroll=20 < minBet=25
    expect(mp.canAct).toBe(false)

    // Turn belongs to s1 -> local s0 cannot act
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 2000,
      snapshot: makeSnapshot({
        phase: 'player-turns',
        activeTurnSeatId: 's1',
        activeHandIndex: 0,
        seats: [
          makeSeat({
            seatId: 's0',
            bankroll: 500,
            hands: [makeHand({ cards: [makeCard('1', '8'), makeCard('2', '8', 'hearts')], bet: 100 })]
          }),
          makeSeat({ seatId: 's1', seatIndex: 1 })
        ]
      })
    })
    expect(mp.canAct).toBe(false)
    expect(mp.allowSplit).toBe(false)

    // Now s0's turn with matching 8-8 pair and 1 hand -> allowSplit true
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 3000,
      snapshot: makeSnapshot({
        phase: 'player-turns',
        activeTurnSeatId: 's0',
        activeHandIndex: 0,
        seats: [
          makeSeat({
            seatId: 's0',
            bankroll: 200,
            hands: [makeHand({ cards: [makeCard('1', '8'), makeCard('2', '8', 'hearts')], bet: 100 })]
          })
        ]
      })
    })
    expect(mp.canAct).toBe(true)
    expect(mp.allowHit).toBe(true)
    expect(mp.allowStand).toBe(true)
    expect(mp.allowDouble).toBe(true)
    expect(mp.allowSplit).toBe(true)

    // 2-hand split cap reached: even with matching pair on active hand, allowSplit must be false
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 4000,
      snapshot: makeSnapshot({
        phase: 'player-turns',
        activeTurnSeatId: 's0',
        activeHandIndex: 1,
        seats: [
          makeSeat({
            seatId: 's0',
            bankroll: 500,
            hands: [
              makeHand({ id: 'h1', isSplit: true, isStood: true }),
              makeHand({
                id: 'h2',
                isSplit: true,
                cards: [makeCard('3', '8', 'clubs'), makeCard('4', '8', 'diamonds')],
                bet: 100
              })
            ]
          })
        ]
      })
    })
    expect(mp.allowSplit).toBe(false)
    expect(mp.allowDouble).toBe(true)

    // Insurance eligibility
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 5000,
      snapshot: makeSnapshot({
        phase: 'insurance',
        seats: [
          makeSeat({
            seatId: 's0',
            bankroll: 50,
            insuranceDecided: false,
            hands: [makeHand({ bet: 100 })]
          })
        ]
      })
    })
    expect(mp.allowInsurance).toBe(true)

    // Insufficient funds for insurance (needs 50, has 40)
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 5500,
      snapshot: makeSnapshot({
        phase: 'insurance',
        seats: [
          makeSeat({
            seatId: 's0',
            bankroll: 40,
            insuranceDecided: false,
            hands: [makeHand({ bet: 100 })]
          })
        ]
      })
    })
    expect(mp.allowInsurance).toBe(false)
  })

  it('sends createRoom, rebet, doubleBet, allIn, and gameplay actions over WebSocket', () => {
    const game = useGameStore()
    const mp = useMultiplayerStore()

    // Env / default server URL fallback when blank
    game.updateSettings({ multiplayerServerUrl: '   ' })
    expect(mp.serverUrl).toBe('ws://localhost:3121')

    mp.createRoom({
      nickname: '  Alice  ',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 4,
      fillWithAi: true
    })

    expect(mp.connecting).toBe(true)
    expect(MockWebSocket.instances).toHaveLength(1)
    const ws = MockWebSocket.instances[0]
    expect(ws.url).toBe('ws://localhost:3121')
    expect(game.settings.multiplayerNickname).toBe('Alice')

    ws.triggerOpen()
    expect(ws.parsedSent()).toEqual([
      {
        type: 'create_room',
        nickname: 'Alice',
        loungeId: 'lounge',
        startingBankroll: 1000,
        maxSeats: 4,
        fillWithAi: true
      }
    ])

    // Welcome in round 1 betting
    ws.triggerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-abc',
      serverTime: 1000,
      snapshot: makeSnapshot({
        loungeId: 'lounge', // maxBet 500
        phase: 'betting',
        seats: [makeSeat({ seatId: 's0', nickname: 'Alice', bankroll: 1000, stagedBet: 0 })]
      })
    })
    expect(mp.connecting).toBe(false)
    expect(mp.inRoom).toBe(true)

    // Stage bet and play round so lastBetAmount is recorded as 150
    ws.triggerMessage({
      type: 'room_state',
      serverTime: 1200,
      snapshot: makeSnapshot({
        loungeId: 'lounge',
        phase: 'betting',
        seats: [makeSeat({ seatId: 's0', nickname: 'Alice', bankroll: 1000, stagedBet: 150 })]
      })
    })
    ws.triggerMessage({
      type: 'room_state',
      serverTime: 1500,
      snapshot: makeSnapshot({
        loungeId: 'lounge',
        phase: 'player-turns',
        activeTurnSeatId: 's0',
        seats: [
          makeSeat({
            seatId: 's0',
            nickname: 'Alice',
            bankroll: 850,
            hands: [makeHand({ bet: 150, cards: [makeCard('1', '5'), makeCard('2', '5', 'hearts')] })]
          })
        ]
      })
    })
    expect(mp.lastBetAmount).toBe(150)

    mp.hit()
    mp.stand()
    mp.doubleDown()
    mp.split()
    mp.sendEmote('fire')
    mp.sendChat('  Hello table!  ')

    // Back to betting in round 2 with bankroll 1200 and stagedBet 0
    ws.triggerMessage({
      type: 'room_state',
      serverTime: 3000,
      snapshot: makeSnapshot({
        loungeId: 'lounge', // maxBet: 500
        phase: 'betting',
        seats: [makeSeat({ seatId: 's0', nickname: 'Alice', bankroll: 1200, stagedBet: 0 })]
      })
    })

    mp.rebet()
    mp.doubleBet() // base=lastBetAmount(150) -> 300
    mp.allIn() // clamped to lounge maxBet=500
    mp.addChip(25)
    mp.clearBet()
    mp.toggleSideBet('perfectPairs', 'add')

    // Server updates localSeat with valid stagedBet before toggling Ready
    ws.triggerMessage({
      type: 'room_state',
      serverTime: 3200,
      snapshot: makeSnapshot({
        loungeId: 'lounge',
        phase: 'betting',
        seats: [makeSeat({ seatId: 's0', nickname: 'Alice', bankroll: 1200, stagedBet: 25 })]
      })
    })
    mp.toggleReady()

    const sent = ws.parsedSent().slice(1)
    expect(sent).toEqual([
      { type: 'player_action', action: 'hit' },
      { type: 'player_action', action: 'stand' },
      { type: 'player_action', action: 'double' },
      { type: 'player_action', action: 'split' },
      { type: 'send_emote', emote: 'fire' },
      { type: 'send_chat', text: 'Hello table!' },
      { type: 'set_bet', amount: 150 },
      { type: 'set_bet', amount: 300 },
      { type: 'set_bet', amount: 500 },
      { type: 'add_chip', amount: 25 },
      { type: 'set_bet', amount: 0 },
      { type: 'set_side_bet', sideBet: 'perfectPairs', action: 'add' },
      { type: 'set_ready', ready: true }
    ])
  })

  it('translates MultiplayerErrorCode via t(), calculates pingMs on pong, and expires dead sessions', () => {
    const game = useGameStore()
    game.updateSettings({ locale: 'en' })
    const mp = useMultiplayerStore()

    mp.applyServerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-1',
      serverTime: 1000,
      snapshot: makeSnapshot()
    })

    mp.applyServerMessage({
      type: 'error',
      code: 'NOT_YOUR_TURN',
      message: 'raw error'
    })
    expect(mp.errorMessage).toBe(t('en', 'mp.err.NOT_YOUR_TURN'))
    expect(mp.inRoom).toBe(true)

    mp.clearError()
    expect(mp.errorMessage).toBeNull()

    vi.useFakeTimers()
    vi.setSystemTime(5042)
    mp.applyServerMessage({ type: 'pong', clientTime: 5000, serverTime: 5010 })
    expect(mp.pingMs).toBe(42)

    game.updateSettings({ locale: 'tr' })
    mp.applyServerMessage({
      type: 'error',
      code: 'SESSION_EXPIRED',
      message: 'expired'
    })
    expect(mp.errorMessage).toBe(t('tr', 'mp.err.SESSION_EXPIRED'))
    expect(mp.inRoom).toBe(false)
  })

  it('automatically reconnects with exponential backoff on unintentional close and disables reconnect on leaveRoom', () => {
    vi.useFakeTimers()
    const mp = useMultiplayerStore()

    mp.joinRoom({
      roomCode: 'E21-7K4A9B',
      nickname: 'Bob',
      serverUrl: 'ws://example.com:3121'
    })

    const ws1 = MockWebSocket.instances[0]
    ws1.triggerOpen()
    expect(ws1.parsedSent()).toEqual([
      { type: 'join_room', roomCode: '7K4A9B', nickname: 'Bob' }
    ])

    ws1.triggerMessage({
      type: 'welcome',
      seatId: 's1',
      sessionToken: 'tok-reconnect',
      serverTime: 1000,
      snapshot: makeSnapshot({
        roomCode: '7K4A9B',
        seats: [makeSeat({ seatId: 's1', nickname: 'Bob' })]
      })
    })
    expect(mp.inRoom).toBe(true)

    // 15s ping interval works while open
    vi.advanceTimersByTime(15_000)
    expect(ws1.parsedSent().some((m) => m.type === 'ping')).toBe(true)

    // Unintentional drop -> backoff 1s
    ws1.triggerUnexpectedClose()
    expect(mp.reconnecting).toBe(true)
    expect(MockWebSocket.instances).toHaveLength(1)

    vi.advanceTimersByTime(999)
    expect(MockWebSocket.instances).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(MockWebSocket.instances).toHaveLength(2)

    // Second socket fails too -> backoff 2s
    const ws2 = MockWebSocket.instances[1]
    ws2.triggerUnexpectedClose()
    expect(mp.reconnecting).toBe(true)
    vi.advanceTimersByTime(1999)
    expect(MockWebSocket.instances).toHaveLength(2)
    vi.advanceTimersByTime(1)
    expect(MockWebSocket.instances).toHaveLength(3)

    // Third socket opens -> automatically sends join_room with sessionToken
    const ws3 = MockWebSocket.instances[2]
    ws3.triggerOpen()
    expect(ws3.parsedSent()).toEqual([
      {
        type: 'join_room',
        roomCode: '7K4A9B',
        nickname: 'Bob',
        sessionToken: 'tok-reconnect'
      }
    ])

    ws3.triggerMessage({
      type: 'welcome',
      seatId: 's1',
      sessionToken: 'tok-reconnect',
      serverTime: 4000,
      snapshot: makeSnapshot({
        roomCode: '7K4A9B',
        seats: [makeSeat({ seatId: 's1', nickname: 'Bob' })]
      })
    })
    expect(mp.reconnecting).toBe(false)
    expect(mp.inRoom).toBe(true)

    // Deliberate leaveRoom sends leave_room, disconnects, and does NOT reconnect
    mp.leaveRoom()
    expect(ws3.parsedSent().some((m) => m.type === 'leave_room')).toBe(true)
    expect(mp.inRoom).toBe(false)
    expect(mp.reconnecting).toBe(false)

    vi.advanceTimersByTime(30_000)
    expect(MockWebSocket.instances).toHaveLength(3)
  })

  it('gives up reconnecting after max 5 attempts and reports CONNECTION_FAILED', () => {
    vi.useFakeTimers()
    const game = useGameStore()
    game.updateSettings({ locale: 'en' })
    const mp = useMultiplayerStore()

    mp.joinRoom({ roomCode: '7K4A9B', nickname: 'Bob' })
    const ws1 = MockWebSocket.instances[0]
    ws1.triggerOpen()
    ws1.triggerMessage({
      type: 'welcome',
      seatId: 's1',
      sessionToken: 'tok-max',
      serverTime: 1000,
      snapshot: makeSnapshot({
        roomCode: '7K4A9B',
        seats: [makeSeat({ seatId: 's1', nickname: 'Bob' })]
      })
    })

    // Initial drop + 5 failed attempts: 1s, 2s, 4s, 8s, 16s
    ws1.triggerUnexpectedClose()
    const delays = [1000, 2000, 4000, 8000, 16000]
    delays.forEach((delay, idx) => {
      vi.advanceTimersByTime(delay)
      expect(MockWebSocket.instances).toHaveLength(idx + 2)
      MockWebSocket.instances[idx + 1].triggerUnexpectedClose()
    })

    expect(mp.reconnecting).toBe(false)
    expect(mp.inRoom).toBe(false)
    expect(mp.errorMessage).toBe(t('en', 'mp.err.CONNECTION_FAILED'))

    vi.advanceTimersByTime(60_000)
    expect(MockWebSocket.instances).toHaveLength(6)
  })

  it('MultiplayerClient does not auto-reconnect before session is set or after disconnect()', () => {
    vi.useFakeTimers()
    const onClose = vi.fn()
    const onPingChange = vi.fn()

    const client = new MultiplayerClient({ onClose, onPingChange })
    client.connect('ws://localhost:3121')
    const ws1 = MockWebSocket.instances[0]
    ws1.triggerUnexpectedClose()

    expect(onClose).toHaveBeenCalledWith(
      expect.objectContaining({ intentional: false, willReconnect: false })
    )
    vi.advanceTimersByTime(10_000)
    expect(MockWebSocket.instances).toHaveLength(1)

    // Reconnect works once session is set, and ping/pong reports RTT
    client.connect('ws://localhost:3121')
    const ws2 = MockWebSocket.instances[1]
    ws2.triggerOpen()
    vi.setSystemTime(1000)
    vi.advanceTimersByTime(15_000)
    const pings = ws2.parsedSent().filter((m) => m.type === 'ping')
    expect(pings).toHaveLength(1)
    vi.setSystemTime(16_035)
    ws2.triggerMessage({ type: 'pong', clientTime: 16_000, serverTime: 16_010 })
    expect(onPingChange).toHaveBeenCalledWith(35)

    client.setReconnectSession({ roomCode: 'ABCDEF', nickname: 'Ada', sessionToken: 'tok-9' })
    client.disconnect()
    vi.advanceTimersByTime(10_000)
    expect(MockWebSocket.instances).toHaveLength(2)
  })

  it('supports VITE_MULTIPLAYER_SERVER_URL fallback, insurance/rebuy actions, and input validation errors', () => {
    vi.stubEnv('VITE_MULTIPLAYER_SERVER_URL', 'wss://table.example.com/ws')
    const game = useGameStore()
    game.updateSettings({ locale: 'en', multiplayerServerUrl: '' })

    const mp = useMultiplayerStore()
    expect(mp.serverUrl).toBe('wss://table.example.com/ws')

    // Blank nickname produces INVALID_PAYLOAD error without opening a socket
    mp.createRoom({
      nickname: '   ',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 4,
      fillWithAi: false
    })
    expect(mp.errorMessage).toBe(t('en', 'mp.err.INVALID_PAYLOAD'))
    expect(MockWebSocket.instances).toHaveLength(0)

    // Invalid ws:// URL produces CONNECTION_FAILED without opening a socket
    mp.joinRoom({
      roomCode: '7K4A9B',
      nickname: 'Ada',
      serverUrl: 'http://invalid.example.com'
    })
    expect(mp.errorMessage).toBe(t('en', 'mp.err.CONNECTION_FAILED'))
    expect(MockWebSocket.instances).toHaveLength(0)

    // Valid join sends join_room and supports insurance + rebuy actions
    mp.joinRoom({ roomCode: '7K4A9B', nickname: 'Ada' })
    const ws = MockWebSocket.instances[0]
    expect(ws.url).toBe('wss://table.example.com/ws')
    ws.triggerOpen()

    ws.triggerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-ins',
      serverTime: 1000,
      snapshot: makeSnapshot({
        phase: 'insurance',
        seats: [
          makeSeat({
            seatId: 's0',
            nickname: 'Ada',
            bankroll: 100,
            insuranceDecided: false,
            hands: [makeHand({ bet: 100 })]
          })
        ]
      })
    })
    mp.chooseInsurance(true)

    ws.triggerMessage({
      type: 'room_state',
      serverTime: 2000,
      snapshot: makeSnapshot({
        loungeId: 'monte-carlo', // minBet 25
        phase: 'round-over',
        seats: [makeSeat({ seatId: 's0', nickname: 'Ada', bankroll: 10 })]
      })
    })
    expect(mp.canDeal).toBe(true)
    expect(mp.canRebuy).toBe(true)
    mp.rebuy()
    mp.toggleReady()

    const sent = ws.parsedSent().slice(1)
    expect(sent).toEqual([
      { type: 'insurance_decision', take: true },
      { type: 'rebuy' },
      { type: 'set_ready', ready: true }
    ])

    vi.unstubAllEnvs()
  })

  it('enforces canDeal table wager rules during betting (requires local or other connected valid bet)', () => {
    const mp = useMultiplayerStore()

    // Solo at table with stagedBet=0 -> cannot deal/ready
    mp.applyServerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-deal',
      serverTime: 1000,
      snapshot: makeSnapshot({
        loungeId: 'monte-carlo', // minBet: 25, maxBet: 1500
        phase: 'betting',
        seats: [makeSeat({ seatId: 's0', bankroll: 1000, stagedBet: 0 })]
      })
    })
    expect(mp.canDeal).toBe(false)

    // Other seat disconnected with bet -> still cannot deal
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 1100,
      snapshot: makeSnapshot({
        loungeId: 'monte-carlo',
        phase: 'betting',
        seats: [
          makeSeat({ seatId: 's0', bankroll: 1000, stagedBet: 0 }),
          makeSeat({ seatId: 's1', seatIndex: 1, connected: false, stagedBet: 50, bankroll: 1000 })
        ]
      })
    })
    expect(mp.canDeal).toBe(false)

    // Other connected seat places valid bet >= minBet while local seat sits out cleanly (0 main + 0 side) -> true
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 1200,
      snapshot: makeSnapshot({
        loungeId: 'monte-carlo',
        phase: 'betting',
        seats: [
          makeSeat({ seatId: 's0', bankroll: 1000, stagedBet: 0 }),
          makeSeat({ seatId: 's1', seatIndex: 1, connected: true, stagedBet: 50, bankroll: 1000 })
        ]
      })
    })
    expect(mp.canDeal).toBe(true)

    // Sitting out with leftover side bet > 0 is not a clean sit-out -> false
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 1300,
      snapshot: makeSnapshot({
        loungeId: 'monte-carlo',
        phase: 'betting',
        seats: [
          makeSeat({
            seatId: 's0',
            bankroll: 1000,
            stagedBet: 0,
            stagedSideBets: { perfectPairs: 25, twentyOnePlusThree: 0 }
          }),
          makeSeat({ seatId: 's1', seatIndex: 1, connected: true, stagedBet: 50, bankroll: 1000 })
        ]
      })
    })
    expect(mp.canDeal).toBe(false)

    // Local stagedBet >= minBet but total wager exceeds bankroll -> false
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 1400,
      snapshot: makeSnapshot({
        loungeId: 'monte-carlo',
        phase: 'betting',
        seats: [
          makeSeat({
            seatId: 's0',
            bankroll: 40,
            stagedBet: 25,
            stagedSideBets: { perfectPairs: 25, twentyOnePlusThree: 0 }
          })
        ]
      })
    })
    expect(mp.canDeal).toBe(false)

    // Local valid wager -> true
    mp.applyServerMessage({
      type: 'room_state',
      serverTime: 1500,
      snapshot: makeSnapshot({
        loungeId: 'monte-carlo',
        phase: 'betting',
        seats: [makeSeat({ seatId: 's0', bankroll: 1000, stagedBet: 25 })]
      })
    })
    expect(mp.canDeal).toBe(true)
  })

  it('disables betting, gameplay, insurance, rebuy getters and blocks senders while reconnecting', () => {
    vi.useFakeTimers()
    const mp = useMultiplayerStore()
    mp.joinRoom({ roomCode: '7K4A9B', nickname: 'Alice' })
    const ws1 = MockWebSocket.instances[0]
    ws1.triggerOpen()

    // Start in betting with low bankroll so both canBet, canDeal (via valid bet), and canRebuy would apply,
    // wait: test betting/rebuy first, then player-turns, then insurance while reconnecting
    ws1.triggerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-reconn-guard',
      serverTime: 1000,
      snapshot: makeSnapshot({
        loungeId: 'monte-carlo', // minBet 25
        phase: 'betting',
        seats: [makeSeat({ seatId: 's0', nickname: 'Alice', bankroll: 10, stagedBet: 0 })]
      })
    })
    expect(mp.canBet).toBe(true)
    expect(mp.canRebuy).toBe(true)

    // Drop socket -> reconnecting becomes true
    ws1.triggerUnexpectedClose()
    expect(mp.reconnecting).toBe(true)
    expect(mp.inRoom).toBe(true)

    // Betting / rebuy getters must all be false and senders must be no-ops while reconnecting
    expect(mp.canBet).toBe(false)
    expect(mp.canDeal).toBe(false)
    expect(mp.canRebuy).toBe(false)

    const countBefore = ws1.sent.length
    mp.addChip(25)
    mp.setBet(25)
    mp.clearBet()
    mp.toggleReady()
    mp.rebuy()
    mp.sendEmote('fire')
    mp.sendChat('hello?')
    expect(ws1.sent).toHaveLength(countBefore)

    // Reconnect in player-turns, verify action getters active, then drop ws2
    vi.advanceTimersByTime(1000)
    const ws2 = MockWebSocket.instances[1]
    ws2.triggerOpen()
    ws2.triggerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-reconn-guard',
      serverTime: 1500,
      snapshot: makeSnapshot({
        phase: 'player-turns',
        activeTurnSeatId: 's0',
        seats: [
          makeSeat({
            seatId: 's0',
            nickname: 'Alice',
            bankroll: 500,
            hands: [makeHand({ cards: [makeCard('1', '8'), makeCard('2', '8', 'hearts')], bet: 100 })]
          })
        ]
      })
    })
    expect(mp.reconnecting).toBe(false)
    expect(mp.canAct).toBe(true)
    expect(mp.allowSplit).toBe(true)

    ws2.triggerUnexpectedClose()
    expect(mp.reconnecting).toBe(true)
    expect(mp.canAct).toBe(false)
    expect(mp.allowHit).toBe(false)
    expect(mp.allowStand).toBe(false)
    expect(mp.allowDouble).toBe(false)
    expect(mp.allowSplit).toBe(false)

    const ws2CountBefore = ws2.sent.length
    mp.hit()
    mp.stand()
    mp.doubleDown()
    mp.split()
    mp.sendEmote('clap')
    mp.sendChat('still blocked')
    expect(ws2.sent).toHaveLength(ws2CountBefore)

    // Reconnect in insurance -> allowInsurance true, drop ws3 -> allowInsurance false
    vi.advanceTimersByTime(1000)
    const ws3 = MockWebSocket.instances[2]
    ws3.triggerOpen()
    ws3.triggerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-reconn-guard',
      serverTime: 2500,
      snapshot: makeSnapshot({
        phase: 'insurance',
        seats: [
          makeSeat({
            seatId: 's0',
            nickname: 'Alice',
            bankroll: 500,
            insuranceDecided: false,
            hands: [makeHand({ bet: 100 })]
          })
        ]
      })
    })
    expect(mp.reconnecting).toBe(false)
    expect(mp.allowInsurance).toBe(true)

    ws3.triggerUnexpectedClose()
    expect(mp.reconnecting).toBe(true)
    expect(mp.allowInsurance).toBe(false)
    mp.chooseInsurance(true)
    expect(ws3.parsedSent().some((m) => m.type === 'insurance_decision')).toBe(false)

    // Reconnect in round-over -> canDeal true, drop ws4 -> canDeal false
    vi.advanceTimersByTime(1000)
    const ws4 = MockWebSocket.instances[3]
    ws4.triggerOpen()
    ws4.triggerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-reconn-guard',
      serverTime: 3500,
      snapshot: makeSnapshot({
        phase: 'round-over',
        seats: [makeSeat({ seatId: 's0', nickname: 'Alice', bankroll: 500 })]
      })
    })
    expect(mp.canDeal).toBe(true)
    ws4.triggerUnexpectedClose()
    expect(mp.reconnecting).toBe(true)
    expect(mp.canDeal).toBe(false)
  })

  it('skips auto-reconnect on close code 4000, cleans session state, and surfaces SESSION_EXPIRED', () => {
    vi.useFakeTimers()
    const game = useGameStore()
    game.updateSettings({ locale: 'en' })
    const mp = useMultiplayerStore()

    mp.joinRoom({ roomCode: '7K4A9B', nickname: 'Alice' })
    const ws1 = MockWebSocket.instances[0]
    ws1.triggerOpen()
    ws1.triggerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-displaced',
      serverTime: 1000,
      snapshot: makeSnapshot({
        roomCode: '7K4A9B',
        seats: [makeSeat({ seatId: 's0', nickname: 'Alice' })]
      })
    })
    expect(mp.inRoom).toBe(true)

    ws1.triggerUnexpectedClose(4000, 'Session replaced by new connection')

    expect(mp.reconnecting).toBe(false)
    expect(mp.connecting).toBe(false)
    expect(mp.inRoom).toBe(false)
    expect(mp.localSeatId).toBeNull()
    expect(mp.sessionToken).toBeNull()
    expect(mp.snapshot).toBeNull()
    expect(mp.errorMessage).toBe(t('en', 'mp.err.SESSION_EXPIRED'))

    vi.advanceTimersByTime(60_000)
    expect(MockWebSocket.instances).toHaveLength(1)
  })

  it('aborts an in-flight handshake before welcome when cancelConnecting() is called', () => {
    vi.useFakeTimers()
    const mp = useMultiplayerStore()

    mp.createRoom({
      nickname: 'Alice',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 4,
      fillWithAi: false
    })
    expect(mp.connecting).toBe(true)
    expect(mp.inRoom).toBe(false)
    expect(MockWebSocket.instances).toHaveLength(1)

    const ws = MockWebSocket.instances[0]
    ws.triggerOpen()

    mp.cancelConnecting()
    expect(mp.connecting).toBe(false)
    expect(mp.reconnecting).toBe(false)
    expect(mp.inRoom).toBe(false)
    expect(mp.errorMessage).toBeNull()
    expect(ws.closedWith).toEqual({ code: 1000, reason: 'Client disconnect' })

    // Late welcome on detached socket must not re-enter room
    ws.triggerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-late',
      serverTime: 1000,
      snapshot: makeSnapshot()
    })
    expect(mp.inRoom).toBe(false)

    vi.advanceTimersByTime(30_000)
    expect(MockWebSocket.instances).toHaveLength(1)

    // Safe no-op once already inside a room
    mp.applyServerMessage({
      type: 'welcome',
      seatId: 's0',
      sessionToken: 'tok-active',
      serverTime: 2000,
      snapshot: makeSnapshot()
    })
    expect(mp.inRoom).toBe(true)
    mp.cancelConnecting()
    expect(mp.inRoom).toBe(true)
  })

  it('MultiplayerClient stops reconnecting on 4000-4099 codes and resets state on sync createWebSocket throw', () => {
    vi.useFakeTimers()
    const onClose = vi.fn()
    const onError = vi.fn()
    const onReconnectingChange = vi.fn()

    let attempt = 0
    const client = new MultiplayerClient(
      { onClose, onError, onReconnectingChange },
      {
        createWebSocket: (url) => {
          attempt += 1
          if (attempt === 3) {
            throw new Error('sync dial failure')
          }
          return new MockWebSocket(url) as unknown as WebSocketLike
        }
      }
    )

    client.setReconnectSession({ roomCode: '7K4A9B', nickname: 'Ada', sessionToken: 'tok-1' })
    client.connect('ws://localhost:3121')
    const ws1 = MockWebSocket.instances[0]
    ws1.triggerOpen()

    // Non-retryable app close code 4001 must not schedule reconnect
    ws1.triggerUnexpectedClose(4001, 'Room idle timeout')
    expect(client.isReconnecting()).toBe(false)
    expect(onReconnectingChange).toHaveBeenLastCalledWith(false, 0)
    expect(onClose).toHaveBeenLastCalledWith({
      code: 4001,
      reason: 'Room idle timeout',
      wasClean: false,
      intentional: false,
      willReconnect: false
    })
    vi.advanceTimersByTime(10_000)
    expect(MockWebSocket.instances).toHaveLength(1)

    // Reconnect attempt where createWebSocket throws synchronously cleans reconnecting state
    client.setReconnectSession({ roomCode: '7K4A9B', nickname: 'Ada', sessionToken: 'tok-2' })
    client.connect('ws://localhost:3121')
    const ws2 = MockWebSocket.instances[1]
    ws2.triggerUnexpectedClose(1006, 'drop')
    expect(client.isReconnecting()).toBe(true)

    vi.advanceTimersByTime(1000)
    expect(onError).toHaveBeenCalledTimes(1)
    expect(client.isReconnecting()).toBe(false)
    expect(onReconnectingChange).toHaveBeenLastCalledWith(false, 0)
    expect(onClose).toHaveBeenLastCalledWith(
      expect.objectContaining({ code: 1006, willReconnect: false })
    )
  })
})
