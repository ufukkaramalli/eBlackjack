// src/shared/multiplayer/roomEngine.test.ts
import { describe, expect, it } from 'vitest'
import type { Card } from '../types'
import { MAX_CHAT_HISTORY } from './protocol'
import {
  MP_TIMERS,
  appendChat,
  appendEmote,
  applyPlayerAction,
  applyRebuy,
  buildPublicSnapshot,
  createRoomState,
  handleDisconnect,
  joinRoom,
  leaveRoom,
  setReady,
  stageBetAction,
  stepAiOrDealer,
  submitInsuranceDecision,
  tickRoomTimers,
  toggleSideBet
} from './roomEngine'

const c = (id: string, rank: Card['rank'], suit: Card['suit'] = 'spades', faceUp = true): Card => ({
  id,
  rank,
  suit,
  faceUp
})

const padShoe = (count = 100, rank: Card['rank'] = '5'): Card[] =>
  Array.from({ length: count }, (_, i) => c(`pad-${i}`, rank))

describe('multiplayer roomEngine', () => {
  it('strips shoe and dealer hidden hole card identity from PublicRoomSnapshot until reveal', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'monte-carlo',
      startingBankroll: 1000,
      maxSeats: 4,
      fillWithAi: false,
      nowMs: 1000
    })
    room.shoe = [
      c('p1', '10'),
      c('d1', '9'),
      c('p2', '8'),
      c('d2', 'K'), // hidden hole card
      ...padShoe()
    ]
    const hostId = room.seats[0].seatId
    let next = stageBetAction(room, hostId, { type: 'set', amount: 100 }, 1100).state
    next = setReady(next, hostId, true, 1200).state

    expect(next.phase).toBe('player-turns')
    const snap = buildPublicSnapshot(next, 1250)
    const json = JSON.stringify(snap)
    expect((snap as unknown as Record<string, unknown>).shoe).toBeUndefined()
    expect(snap.dealerCards[1]).toEqual({ id: 'd2', faceUp: false })
    expect(json).not.toContain('"d2","faceUp":false,"rank"')
    expect(json).not.toContain(next.seats[0].sessionToken)
  })

  it('rejects out-of-turn or spoofed seat actions and enforces 2-hand split cap', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 3,
      fillWithAi: false,
      nowMs: 1000
    })
    const joined = joinRoom(room, { nickname: 'Guest', nowMs: 1050 })
    expect(joined.ok).toBe(true)
    if (!joined.ok) return

    let r = joined.state
    const s0 = r.seats[0].seatId
    const s1 = r.seats[1].seatId
    r.shoe = [
      c('s0a', '8'),
      c('d1', '6'),
      c('s1a', '10'),
      c('s0b', '8', 'hearts'),
      c('d2', '10'),
      c('s1b', '9'),
      c('sp1', '8', 'diamonds'), // s0 splits and gets another 8 -> cannot split 3rd time!
      c('sp2', '3'),
      ...padShoe(100, '7')
    ]
    r = stageBetAction(r, s0, { type: 'set', amount: 100 }, 1100).state
    r = stageBetAction(r, s1, { type: 'set', amount: 100 }, 1150).state
    r = setReady(r, s0, true, 1200).state
    r = setReady(r, s1, true, 1250).state

    // Out-of-turn guest action rejected
    const badTurn = applyPlayerAction(r, s1, 'hit', 1300)
    expect(badTurn.ok).toBe(false)

    // Host splits once (2 hands allowed), second split rejected
    const split1 = applyPlayerAction(r, s0, 'split', 1350)
    expect(split1.ok).toBe(true)
    expect(split1.state.seats[0].hands).toHaveLength(2)

    const split2 = applyPlayerAction(split1.state, s0, 'split', 1400)
    expect(split2.ok).toBe(false)
  })

  it('auto-stands disconnected active seat and resets empty betting countdown cleanly', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'monte-carlo', // minBet = 25
      startingBankroll: 1000,
      maxSeats: 2,
      fillWithAi: false,
      nowMs: 1000
    })
    const hostId = room.seats[0].seatId

    // Stage bet, then clear -> betting deadline resets or if below minBet expires cleanly without dealing
    let r = stageBetAction(room, hostId, { type: 'set', amount: 50 }, 1100).state
    expect(r.phaseDeadlineMs).toBe(16100)
    r = stageBetAction(r, hostId, { type: 'set', amount: 0 }, 1200).state
    r = tickRoomTimers(r, 17000).state
    expect(r.phase).toBe('betting')
    expect(r.phaseDeadlineMs).toBeNull()

    // Deal active hand then disconnect host -> immediate auto-stand advances to dealer turn
    r.shoe = [
      c('p1', '9'),
      c('d1', '7'),
      c('p2', '8'),
      c('d2', '10'),
      ...padShoe()
    ]
    r = stageBetAction(r, hostId, { type: 'set', amount: 100 }, 18000).state
    r = setReady(r, hostId, true, 18100).state
    expect(r.phase).toBe('player-turns')

    r = handleDisconnect(r, hostId, 18200).state
    expect(r.phase).not.toBe('player-turns')
  })

  it('tracks rebuy netProfit accurately and settles insurance before player turns', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge',
      startingBankroll: 500,
      maxSeats: 2,
      fillWithAi: false,
      nowMs: 1000
    })
    const hostId = room.seats[0].seatId
    room.seats[0].bankroll = 0
    const rebought = applyRebuy(room, hostId, 1100)
    expect(rebought.ok).toBe(true)
    expect(rebought.state.seats[0].bankroll).toBe(500)
    expect(rebought.state.seats[0].rebuys).toBe(1)
    expect(buildPublicSnapshot(rebought.state, 1100).scoreboard[0].netProfit).toBe(-500)

    const r = rebought.state
    r.shoe = [
      c('p1', '10'),
      c('d1', 'A'),
      c('p2', '9'),
      c('d2', '9'),
      ...padShoe(100, '6')
    ]
    let d = stageBetAction(r, hostId, { type: 'set', amount: 100 }, 1200).state
    d = setReady(d, hostId, true, 1300).state
    expect(d.phase).toBe('insurance')

    d = submitInsuranceDecision(d, hostId, false, 1400).state
    expect(d.phase).toBe('player-turns')
  })

  it('fills up to 2 AI companions and trims them at next betting reset when humans join mid-hand', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 3,
      fillWithAi: true,
      nowMs: 1000
    })
    expect(room.aiSeats).toHaveLength(2)

    const hostId = room.seats[0].seatId
    room.shoe = [
      c('p1', '10'),
      c('d1', '7'),
      c('p2', '9'),
      c('d2', '10'),
      c('ai1a', '10'),
      c('ai1b', '8'),
      c('ai2a', '10'),
      c('ai2b', '7'),
      ...padShoe()
    ]
    let r = stageBetAction(room, hostId, { type: 'set', amount: 50 }, 1100).state
    r = setReady(r, hostId, true, 1200).state
    expect(r.phase).toBe('player-turns')

    // Guest joins mid-hand -> spectating, AI count unchanged until round resets to betting
    const joined1 = joinRoom(r, { nickname: 'Guest1', nowMs: 1250 })
    expect(joined1.ok).toBe(true)
    if (!joined1.ok) return
    r = joined1.state
    expect(r.seats[1].status).toBe('spectating')
    expect(r.aiSeats).toHaveLength(2)

    // Guest2 joins mid-hand -> room now has 3 humans == maxSeats, still 2 AI mid-hand
    const joined2 = joinRoom(r, { nickname: 'Guest2', nowMs: 1260 })
    expect(joined2.ok).toBe(true)
    if (!joined2.ok) return
    r = joined2.state
    expect(r.aiSeats).toHaveLength(2)

    // Host stands -> AI turns -> dealer turn -> round-over -> betting reset trims AI to 0
    r = applyPlayerAction(r, hostId, 'stand', 1300).state
    expect(r.phase).toBe('ai-turns')
    r = tickRoomTimers(r, 10000).state
    expect(r.phase).toBe('round-over')

    r = tickRoomTimers(r, 15000).state
    expect(r.phase).toBe('betting')
    expect(r.aiSeats).toHaveLength(0)
  })

  it('defers mid-hand disconnect removal past 30s until round-over and expires sessionToken', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 3,
      fillWithAi: false,
      nowMs: 1000
    })
    const joined = joinRoom(room, { nickname: 'Guest', nowMs: 1050 })
    expect(joined.ok).toBe(true)
    if (!joined.ok) return
    const guestId = joined.seatId
    const guestToken = joined.sessionToken

    let r = joined.state
    const hostId = r.seats[0].seatId
    r.shoe = [
      c('s0a', '10'),
      c('s1a', '10'),
      c('d1', '7'),
      c('s0b', '9'),
      c('s1b', '8'),
      c('d2', '10'),
      ...padShoe()
    ]
    r = stageBetAction(r, hostId, { type: 'set', amount: 100 }, 1100).state
    r = stageBetAction(r, guestId, { type: 'set', amount: 100 }, 1150).state
    r = setReady(r, hostId, true, 1200).state
    r = setReady(r, guestId, true, 1250).state

    // Guest disconnects while host is still acting
    r = handleDisconnect(r, guestId, 1300).state
    expect(r.seats).toHaveLength(2)

    // Past 30s grace while still mid-hand -> deferred (not removed yet!)
    // Host has not expired turn? Wait: turn timer is 25s, so keep turn alive by hitting/checking at +31s?
    // Host splits/acts or we test during dealer/player turn before turn timeout:
    // Actually tickRoomTimers at 1300 + 30_001 would also auto-stand host if turn was 25s!
    // Keep host turn alive by acting at t=20_000 (e.g. stand? No, if host has 5+4, hit at 20_000 resets turn deadline to 45_000!)
    // Let's verify using a fresh deal where host has 2+3 so host hits at 20_000 to keep turn alive past guest's 30s grace!
    const room2 = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 3,
      fillWithAi: false,
      nowMs: 1000
    })
    const j2 = joinRoom(room2, { nickname: 'Guest', nowMs: 1050 })
    if (!j2.ok) throw new Error('join failed')
    let g = j2.state
    const h2 = g.seats[0].seatId
    const g2 = j2.seatId
    const g2Token = j2.sessionToken
    g.shoe = [
      c('h1', '2'),
      c('g1', '10'),
      c('d1', '7'),
      c('h2', '3'),
      c('g2', '9'),
      c('d2', '10'),
      c('hit1', '4'),
      ...padShoe()
    ]
    g = stageBetAction(g, h2, { type: 'set', amount: 100 }, 1100).state
    g = stageBetAction(g, g2, { type: 'set', amount: 100 }, 1150).state
    g = setReady(g, h2, true, 1200).state
    g = setReady(g, g2, true, 1250).state

    g = handleDisconnect(g, g2, 1300).state
    g = applyPlayerAction(g, h2, 'hit', 20000).state // resets host turn deadline to 45000
    expect(g.phase).toBe('player-turns')

    // At 32000 (> 1300 + 30000), guest grace expired mid-hand -> still in seats (deferred!)
    g = tickRoomTimers(g, 32000).state
    expect(g.phase).toBe('player-turns')
    expect(g.seats).toHaveLength(2)

    // Trying to reclaim expired session returns SESSION_EXPIRED
    const lateRejoin = joinRoom(g, { nickname: 'Guest', nowMs: 32100, sessionToken: g2Token })
    expect(lateRejoin.ok).toBe(false)
    if (!lateRejoin.ok) {
      expect(lateRejoin.code).toBe('SESSION_EXPIRED')
    }

    // Host stands -> dealer wins/loses -> settles guest payout, THEN removes pendingRemoval guest upon entering round-over
    g = applyPlayerAction(g, h2, 'stand', 32500).state
    expect(g.phase).toBe('dealer-turn')
    g = tickRoomTimers(g, 34000).state
    expect(g.phase).toBe('round-over')
    expect(g.seats).toHaveLength(1)
    expect(g.seats[0].seatId).toBe(h2)
    expect(guestToken).toBeTruthy()
  })

  it('migrates host immediately on leaveRoom and after 15s hostGraceMs on disconnect', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 3,
      fillWithAi: false,
      nowMs: 1000
    })
    const j1 = joinRoom(room, { nickname: 'Alice', nowMs: 1100 })
    if (!j1.ok) throw new Error('join failed')
    const j2 = joinRoom(j1.state, { nickname: 'Bob', nowMs: 1200 })
    if (!j2.ok) throw new Error('join failed')

    const hostId = j2.state.seats[0].seatId
    const aliceId = j1.seatId
    const bobId = j2.seatId

    // Disconnect host -> host does NOT migrate before 15s
    let r = handleDisconnect(j2.state, hostId, 2000).state
    r = tickRoomTimers(r, 2000 + MP_TIMERS.hostGraceMs - 1).state
    expect(r.hostSeatId).toBe(hostId)

    // Past 15s hostGraceMs -> migrates to lowest seatIndex connected seat (Alice)
    r = tickRoomTimers(r, 2000 + MP_TIMERS.hostGraceMs).state
    expect(r.hostSeatId).toBe(aliceId)

    // Alice explicitly leaves -> migrates immediately to Bob
    r = leaveRoom(r, aliceId, 18000).state
    expect(r.hostSeatId).toBe(bobId)
  })

  it('settles Perfect Pairs and 21+3 side bets immediately on deal and respects lounge limits', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge', // chip[0]=5, maxSideBet=100
      startingBankroll: 1000,
      maxSeats: 2,
      fillWithAi: false,
      nowMs: 1000
    })
    const hostId = room.seats[0].seatId

    let r = stageBetAction(room, hostId, { type: 'set', amount: 50 }, 1100).state
    r = toggleSideBet(r, hostId, 'perfectPairs', 'add', 1150, 10).state
    r = toggleSideBet(r, hostId, 'twentyOnePlusThree', 'add', 1160, 10).state

    const tooBigSide = toggleSideBet(r, hostId, 'perfectPairs', 'add', 1170, 95)
    expect(tooBigSide.ok).toBe(false)

    // Suited trips (Q spades, Q spades, Q spades) => PP 25:1 (payout 260) + 21+3 100:1 (payout 1010)
    r.shoe = [
      c('p1', 'Q', 'spades'),
      c('d1', 'Q', 'spades'),
      c('p2', 'Q', 'spades'),
      c('d2', '7', 'clubs'),
      ...padShoe()
    ]
    r = setReady(r, hostId, true, 1200).state
    // Bankroll = 1000 - 50 - 20 + 260 + 1010 = 2200
    expect(r.seats[0].bankroll).toBe(2200)
    expect(r.seats[0].sideBetResults).toHaveLength(2)
    expect(r.seats[0].sideBetResults[0].kind).toBe('perfect-pair')
    expect(r.seats[0].sideBetResults[1].kind).toBe('suited-trips')
  })

  it('rate-limits chat & emotes and caps chat history to MAX_CHAT_HISTORY', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 2,
      fillWithAi: false,
      nowMs: 1000
    })
    const hostId = room.seats[0].seatId

    const e1 = appendEmote(room, hostId, 'fire', 1000)
    expect(e1.ok).toBe(true)
    expect(e1.events[0]).toMatchObject({ kind: 'emote', seatId: hostId, emote: 'fire' })

    const e2 = appendEmote(e1.state, hostId, 'clap', 2000) // < 1500ms
    expect(e2.ok).toBe(false)
    if (!e2.ok) expect(e2.code).toBe('RATE_LIMITED')

    const e3 = appendEmote(e1.state, hostId, 'clap', 2500)
    expect(e3.ok).toBe(true)

    let state = e3.state
    const c1 = appendChat(state, hostId, 'Hello!', 3000)
    expect(c1.ok).toBe(true)
    const cSpam = appendChat(c1.state, hostId, 'Too fast', 3500) // < 1000ms
    expect(cSpam.ok).toBe(false)
    if (!cSpam.ok) expect(cSpam.code).toBe('RATE_LIMITED')

    state = c1.state
    for (let i = 0; i < MAX_CHAT_HISTORY + 5; i++) {
      state = appendChat(state, hostId, `msg-${i}`, 5000 + i * 1100).state
    }
    expect(state.chat).toHaveLength(MAX_CHAT_HISTORY)
    expect(state.chat[0].text).toBe('msg-5')
  })

  it('settles insurance 2:1 on dealer natural blackjack and skips directly to round-over', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 2,
      fillWithAi: false,
      nowMs: 1000
    })
    const hostId = room.seats[0].seatId
    room.shoe = [
      c('p1', '10'),
      c('d1', 'A'),
      c('p2', '9'),
      c('d2', 'K'),
      ...padShoe()
    ]
    let r = stageBetAction(room, hostId, { type: 'set', amount: 100 }, 1100).state
    r = setReady(r, hostId, true, 1200).state
    expect(r.phase).toBe('insurance')

    const res = submitInsuranceDecision(r, hostId, true, 1300)
    expect(res.ok).toBe(true)
    expect(res.state.phase).toBe('round-over')
    // Bet 100 lost (-100), Insurance 50 won 2:1 (+100 profit => 150 returned) -> bankroll = 1000
    expect(res.state.seats[0].insuranceOutcome).toBe('won')
    expect(res.state.seats[0].bankroll).toBe(1000)
    expect(res.state.dealerCards.every((card) => card.faceUp)).toBe(true)
  })

  it('handles Split Aces auto-stand, Double Down, and H17 vs S17 dealer rules', () => {
    // Test Split Aces + H17
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge', // H17 = true
      startingBankroll: 1000,
      maxSeats: 2,
      fillWithAi: false,
      nowMs: 1000
    })
    const hostId = room.seats[0].seatId
    room.shoe = [
      c('p1', 'A', 'spades'),
      c('d1', 'A', 'hearts'),
      c('p2', 'A', 'diamonds'),
      c('d2', '6', 'clubs'), // dealer soft 17 -> hits under H17!
      c('sp1', '9', 'spades'), // split hand 0 => 20
      c('sp2', '8', 'hearts'), // split hand 1 => 19
      c('d3', '4', 'diamonds'), // dealer draws 4 -> 21!
      ...padShoe()
    ]
    let r = stageBetAction(room, hostId, { type: 'set', amount: 100 }, 1100).state
    r = setReady(r, hostId, true, 1200).state
    expect(r.phase).toBe('insurance')
    r = submitInsuranceDecision(r, hostId, false, 1300).state
    expect(r.phase).toBe('player-turns')

    // Split Aces -> both hands auto-stand -> moves immediately to dealer-turn
    const splitRes = applyPlayerAction(r, hostId, 'split', 1400)
    expect(splitRes.ok).toBe(true)
    expect(splitRes.state.seats[0].hands).toHaveLength(2)
    expect(splitRes.state.seats[0].hands[0].isSplitAces).toBe(true)
    expect(splitRes.state.seats[0].hands[0].isStood).toBe(true)
    expect(splitRes.state.seats[0].hands[1].isStood).toBe(true)
    expect(splitRes.state.phase).toBe('dealer-turn')

    // Step 1 flips hole card (soft 17 -> H17 draws next), Step 2 draws '4' -> 21 & settles
    const step1 = stepAiOrDealer(splitRes.state, 2000)
    expect(step1.state.phase).toBe('dealer-turn')
    const step2 = stepAiOrDealer(step1.state, 2600)
    expect(step2.state.phase).toBe('round-over')
    expect(step2.state.dealerCards).toHaveLength(3)
    expect(step2.state.seats[0].hands[0].outcome).toBe('lose')

    // Test Double Down + S17 in Monte Carlo (dealer stands on soft 17)
    const mc = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'monte-carlo', // S17 (defaultDealerHitsSoft17 = false)
      startingBankroll: 1000,
      maxSeats: 2,
      fillWithAi: false,
      nowMs: 1000
    })
    const mcHost = mc.seats[0].seatId
    mc.shoe = [
      c('p1', '6'),
      c('d1', '6'),
      c('p2', '5'),
      c('d2', 'A'), // dealer soft 17 -> stands under S17!
      c('dbl', '10'), // player doubles 11 -> 21
      ...padShoe()
    ]
    let m = stageBetAction(mc, mcHost, { type: 'set', amount: 100 }, 1100).state
    m = setReady(m, mcHost, true, 1200).state
    const dbl = applyPlayerAction(m, mcHost, 'double', 1300)
    expect(dbl.ok).toBe(true)
    expect(dbl.state.seats[0].hands[0].bet).toBe(200)
    expect(dbl.state.seats[0].hands[0].isDoubled).toBe(true)
    expect(dbl.state.phase).toBe('dealer-turn')

    const s17Step = stepAiOrDealer(dbl.state, 1900)
    expect(s17Step.state.phase).toBe('round-over')
    expect(s17Step.state.dealerCards).toHaveLength(2)
    expect(s17Step.state.seats[0].hands[0].outcome).toBe('win')
    expect(s17Step.state.seats[0].bankroll).toBe(1200)
  })

  it('auto-stands on 25s turn timeout, enforces ROOM_FULL, advances on mid-hand leaveRoom, and isolates snapshots', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 2,
      fillWithAi: false,
      nowMs: 1000
    })
    const j1 = joinRoom(room, { nickname: 'Guest', nowMs: 1050 })
    if (!j1.ok) throw new Error('join failed')
    const full = joinRoom(j1.state, { nickname: 'Extra', nowMs: 1060 })
    expect(full.ok).toBe(false)
    if (!full.ok) expect(full.code).toBe('ROOM_FULL')

    let r = j1.state
    const s0 = r.seats[0].seatId
    const s1 = r.seats[1].seatId
    r.shoe = [
      c('s0a', '5'),
      c('s1a', '6'),
      c('d1', '9'),
      c('s0b', '7'),
      c('s1b', '8'),
      c('d2', '10'),
      ...padShoe()
    ]
    r = stageBetAction(r, s0, { type: 'set', amount: 50 }, 1100).state
    r = stageBetAction(r, s1, { type: 'set', amount: 50 }, 1150).state
    r = setReady(r, s0, true, 1200).state
    r = setReady(r, s1, true, 1250).state
    expect(r.activeTurnSeatId).toBe(s0)

    // Mutating snapshot must not mutate internal state
    const snap = buildPublicSnapshot(r, 1260)
    snap.seats[0].bankroll = 999999
    expect(r.seats[0].bankroll).toBe(950)

    // 25s turn timer expires on s0 -> auto-stands s0 and advances to s1
    r = tickRoomTimers(r, 1250 + MP_TIMERS.turnMs).state
    expect(r.phase).toBe('player-turns')
    expect(r.activeTurnSeatId).toBe(s1)

    // s1 leaves mid-hand -> advances cleanly out of player-turns
    r = leaveRoom(r, s1, 27000).state
    expect(r.seats).toHaveLength(1)
    expect(r.phase).toBe('dealer-turn')
  })

  it('excludes seats disconnected during betting from dealRound without charging bankroll', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'lounge',
      startingBankroll: 1000,
      maxSeats: 2,
      fillWithAi: false,
      nowMs: 1000
    })
    const joined = joinRoom(room, { nickname: 'Guest', nowMs: 1050 })
    if (!joined.ok) throw new Error('join failed')

    let r = joined.state
    const hostId = r.seats[0].seatId
    const guestId = joined.seatId
    r.shoe = [
      c('h1', '10'),
      c('d1', '7'),
      c('h2', '9'),
      c('d2', '10'),
      ...padShoe()
    ]

    r = stageBetAction(r, hostId, { type: 'set', amount: 100 }, 1100).state
    r = stageBetAction(r, guestId, { type: 'set', amount: 100 }, 1150).state
    r = toggleSideBet(r, guestId, 'perfectPairs', 'add', 1160, 25).state
    r = toggleSideBet(r, guestId, 'twentyOnePlusThree', 'add', 1170, 25).state

    // Guest disconnects during betting, then Host starts the round
    r = handleDisconnect(r, guestId, 1200).state
    r = setReady(r, hostId, true, 1250).state

    expect(r.phase).toBe('player-turns')
    expect(r.activeTurnSeatId).toBe(hostId)

    const hostSeat = r.seats.find((s) => s.seatId === hostId)!
    const guestSeat = r.seats.find((s) => s.seatId === guestId)!

    expect(hostSeat.status).toBe('active')
    expect(hostSeat.hands).toHaveLength(1)
    expect(hostSeat.bankroll).toBe(900)

    expect(guestSeat.connected).toBe(false)
    expect(guestSeat.status).toBe('spectating')
    expect(guestSeat.hands).toHaveLength(0)
    expect(guestSeat.bankroll).toBe(1000)
    expect(guestSeat.stagedBet).toBe(0)
    expect(guestSeat.stagedSideBets).toEqual({ perfectPairs: 0, twentyOnePlusThree: 0 })
  })

  it('re-arms betting phaseDeadlineMs when a disconnected bettor reconnects during betting', () => {
    const room = createRoomState({
      roomCode: '7K4A9B',
      hostNickname: 'Host',
      loungeId: 'monte-carlo', // minBet = 25
      startingBankroll: 1000,
      maxSeats: 2,
      fillWithAi: false,
      nowMs: 1000
    })
    const hostId = room.seats[0].seatId
    const hostToken = room.seats[0].sessionToken

    // Host stages a valid bet -> betting timer arms
    let r = stageBetAction(room, hostId, { type: 'set', amount: 50 }, 1100).state
    expect(r.phaseDeadlineMs).toBe(1100 + MP_TIMERS.bettingMs)

    // Sole bettor disconnects -> phaseDeadlineMs clears to null
    r = handleDisconnect(r, hostId, 1200).state
    expect(r.seats[0].connected).toBe(false)
    expect(r.phaseDeadlineMs).toBeNull()

    // Bettor reconnects via sessionToken during betting -> phaseDeadlineMs re-arms
    const rejoined = joinRoom(r, {
      nickname: 'Host',
      sessionToken: hostToken,
      nowMs: 2500
    })
    expect(rejoined.ok).toBe(true)
    if (!rejoined.ok) return

    expect(rejoined.state.seats[0].connected).toBe(true)
    expect(rejoined.state.phase).toBe('betting')
    expect(rejoined.state.phaseDeadlineMs).toBe(2500 + MP_TIMERS.bettingMs)
  })
})
