import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createDefaultPersistedState, type Card, type Rank } from '@shared/types'
import { useGameStore } from './gameStore'

function makeCard(id: string, rank: Rank, faceUp = true): Card {
  return { id, suit: 'spades', rank, faceUp }
}

describe('gameStore strategy coach and Hi-Lo card counting', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.stubGlobal('window', {})
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('counts only face-up cards during play, counts dealer hole card only on reveal, and resets on deckCount change', async () => {
    vi.useFakeTimers()
    const store = useGameStore()
    await store.init()
    store.updateSettings({ animationSpeed: 'fast', aiTablematesEnabled: false })

    // Shoe is drawn from index 0: P1=5(+1), D1=9(0), P2=2(+1), D2=K(-1), remaining filler cards
    const filler = Array.from({ length: 120 }, (_, i) => makeCard(`f-${i}`, '8'))
    store.round.shoe = [
      makeCard('p1', '5'),
      makeCard('d1', '9'),
      makeCard('p2', '2'),
      makeCard('d2', 'K'),
      ...filler
    ]

    store.setBet(100)
    const dealPromise = store.deal()
    await vi.runAllTimersAsync()
    await dealPromise

    expect(store.round.phase).toBe('player-turn')
    // Visible: P1=5 (+1), D1=9 (0), P2=2 (+1) => RC = +2; hidden D2=K must NOT be counted yet
    expect(store.runningCount).toBe(2)

    // Stand -> dealer reveals D2=K (-1), stands on 19 => RC becomes +1
    store.stand()
    await vi.runAllTimersAsync()

    expect(store.round.phase).toBe('round-over')
    expect(store.runningCount).toBe(1)

    // Changing deck count creates a fresh shoe and resets count to 0
    store.updateSettings({ deckCount: 4 })
    expect(store.runningCount).toBe(0)
  })

  it('records strategy decisions, mistakes by category, accuracy %, and coachFeedback', async () => {
    vi.useFakeTimers()
    const store = useGameStore()
    await store.init()
    store.updateSettings({ animationSpeed: 'fast', coachEnabled: true, aiTablematesEnabled: false })

    // Rig a player-turn state directly: 16 vs dealer 10 (Basic Strategy: hit)
    const filler = Array.from({ length: 100 }, (_, i) => makeCard(`f-${i}`, '7'))
    store.round.shoe = [
      makeCard('p1', '10'),
      makeCard('d1', '10'),
      makeCard('p2', '6'),
      makeCard('d2', '7'),
      ...filler
    ]
    store.setBet(100)
    const p = store.deal()
    await vi.runAllTimersAsync()
    await p

    // Mistake: Stand on Hard 16 vs 10
    store.stand()
    expect(store.stats.strategy.decisions).toBe(1)
    expect(store.stats.strategy.correct).toBe(0)
    expect(store.stats.strategy.currentStreak).toBe(0)
    expect(store.stats.strategy.mistakesByCategory.hard).toBe(1)
    expect(store.strategyAccuracy).toBe(0)
    expect(store.coachFeedback).toMatchObject({
      isCorrect: false,
      chosenLabel: 'Kal',
      recommendedLabel: 'Kart Çek',
      handSummary: '10,6 (16)',
      dealerLabel: '10'
    })
    expect(store.coachFeedback?.reason).toContain('10')

    // Feedback auto-clears after 5000ms once timers run
    await vi.runAllTimersAsync()
    expect(store.coachFeedback).toBeNull()

    // Second hand: Hard 18 vs dealer 6 -> Stand (correct)
    store.round.shoe = [
      makeCard('p3', '10'),
      makeCard('d3', '6'),
      makeCard('p4', '8'),
      makeCard('d4', '10'),
      ...filler
    ]
    store.setBet(100)
    const p2 = store.deal()
    await vi.runAllTimersAsync()
    await p2

    store.stand()
    expect(store.stats.strategy.decisions).toBe(2)
    expect(store.stats.strategy.correct).toBe(1)
    expect(store.stats.strategy.currentStreak).toBe(1)
    expect(store.strategyAccuracy).toBe(50)
    expect(store.coachFeedback?.isCorrect).toBe(true)
    expect(store.coachFeedback?.handSummary).toBe('10,8 (18)')
    expect(store.coachFeedback?.dealerLabel).toBe('6')
    expect(store.coachFeedback?.reason).toContain('18')
    expect(store.coachFeedback?.streak).toBe(1)
    await vi.runAllTimersAsync()

    // When coachEnabled is false, feedback toast is not emitted
    store.coachFeedback = null
    store.updateSettings({ coachEnabled: false })
    store.round.shoe = [
      makeCard('p5', '10'),
      makeCard('d5', '10'),
      makeCard('p6', '6'),
      makeCard('d6', '7'),
      ...filler
    ]
    store.setBet(100)
    const p3 = store.deal()
    await vi.runAllTimersAsync()
    await p3

    store.stand()
    await vi.runAllTimersAsync()
    expect(store.coachFeedback).toBeNull()
  })

  it('exposes activeHintAction only when both coachEnabled and showMoveHints are enabled', async () => {
    vi.useFakeTimers()
    const store = useGameStore()
    await store.init()
    store.updateSettings({ animationSpeed: 'fast', coachEnabled: true, showMoveHints: false, aiTablematesEnabled: false })

    const filler = Array.from({ length: 100 }, (_, i) => makeCard(`f-${i}`, '7'))
    store.round.shoe = [
      makeCard('p1', '10'),
      makeCard('d1', '10'),
      makeCard('p2', '6'),
      makeCard('d2', '7'),
      ...filler
    ]
    store.setBet(100)
    const p = store.deal()
    await vi.runAllTimersAsync()
    await p

    expect(store.currentAdvice?.action).toBe('hit')
    expect(store.activeHintAction).toBeNull()
    expect(store.hintPeeked).toBe(false)

    // Per-hand peek exposes the advice and resets after the player acts
    store.toggleHintPeek()
    expect(store.hintPeeked).toBe(true)
    store.hit()
    expect(store.hintPeeked).toBe(false)
    await vi.runAllTimersAsync()

    // Start a fresh turn to test showMoveHints toggle
    store.round.shoe = [
      makeCard('p7', '10'),
      makeCard('d7', '10'),
      makeCard('p8', '6'),
      makeCard('d8', '7'),
      ...filler
    ]
    store.setBet(100)
    const p2 = store.deal()
    await vi.runAllTimersAsync()
    await p2

    store.updateSettings({ showMoveHints: true })
    expect(store.activeHintAction).toBe('hit')

    store.updateSettings({ coachEnabled: false })
    expect(store.activeHintAction).toBeNull()
  })

  it('builds chronological bankrollSeries from newest-first round history', async () => {
    const store = useGameStore()
    await store.init()

    const defaults = createDefaultPersistedState()
    store.stats = {
      ...defaults.stats,
      history: [
        {
          id: 'r2',
          timestamp: 200,
          totalBet: 100,
          totalPayout: 150,
          net: 50,
          outcomes: ['win'],
          dealerTotal: 18,
          bankrollAfter: 1050
        },
        {
          id: 'r1',
          timestamp: 100,
          totalBet: 100,
          totalPayout: 0,
          net: -100,
          outcomes: ['lose'],
          dealerTotal: 20,
          bankrollAfter: 1000
        }
      ]
    }

    // Before r1: 1000 - (-100) = 1100; after r1: 1000; after r2: 1050
    expect(store.bankrollSeries).toEqual([1100, 1000, 1050])
  })

  it('reactively translates status, Hi-Lo hints, strategy advice, and feedback when locale changes', async () => {
    vi.useFakeTimers()
    const store = useGameStore()
    await store.init()
    store.updateSettings({ animationSpeed: 'fast', coachEnabled: true, aiTablematesEnabled: false })

    expect(store.tableStatusMessage).toBe('Bahis koyup Dağıt tuşuna basın')

    store.updateSettings({ locale: 'en' })
    expect(store.tableStatusMessage).toBe('Place a bet and press Deal')
    expect(store.hiLo.betMultiplierHint).toBe('1x standard')

    store.updateSettings({ locale: 'de' })
    expect(store.tableStatusMessage).toBe('Einsatz platzieren und auf Geben drücken')
    expect(store.hiLo.betMultiplierHint).toBe('1x Standard')

    store.updateSettings({ locale: 'la' })
    expect(store.tableStatusMessage).toBe('Sortem pone et Distribue preme')
    expect(store.hiLo.betMultiplierHint).toBe('1x solita')

    // Rig Hard 16 vs dealer Ace in English and verify advice + feedback
    store.updateSettings({ locale: 'en' })
    const filler = Array.from({ length: 100 }, (_, i) => makeCard(`loc-${i}`, '7'))
    store.round.shoe = [
      makeCard('lp1', '10'),
      makeCard('ld1', 'A'),
      makeCard('lp2', '6'),
      makeCard('ld2', '9'),
      ...filler
    ]
    store.setBet(100)
    const p = store.deal()
    await vi.runAllTimersAsync()
    await p

    // Dealer Ace triggers insurance phase first
    expect(store.round.phase).toBe('insurance')
    expect(store.currentAdvice?.dealerLabel).toBe('Ace')
    expect(store.currentAdvice?.label).toBe('Decline Insurance')

    store.chooseInsurance(false)
    expect(store.round.phase).toBe('player-turn')
    expect(store.currentAdvice?.label).toBe('Hit')
    expect(store.currentAdvice?.dealerLabel).toBe('Ace')

    // Wrong move (Stand) in Latin -> checks chosenLabel, recommendedLabel, reason
    store.updateSettings({ locale: 'la' })
    expect(store.currentAdvice?.label).toBe('Trahe')
    store.stand()
    expect(store.coachFeedback).toMatchObject({
      isCorrect: false,
      chosenLabel: 'Sta',
      recommendedLabel: 'Trahe',
      handSummary: '10,6 (16)',
      dealerLabel: 'As'
    })
  })

  it('restricts Strategy Coach, hints, peek, and counting HUD strictly to Classic Lounge while preserving settings', async () => {
    vi.useFakeTimers()
    const store = useGameStore()
    await store.init()
    store.updateSettings({
      animationSpeed: 'fast',
      coachEnabled: true,
      showMoveHints: true,
      cardCountingEnabled: true,
      aiTablematesEnabled: false
    })

    // Entry Classic Lounge supports Coach & Hi-Lo
    expect(store.isCoachSupported).toBe(true)
    expect(store.isCoachActive).toBe(true)
    expect(store.isCardCountingActive).toBe(true)

    // Unlock and enter Monte Carlo
    store.round.bankroll = 5000
    store.selectLounge('monte-carlo')
    expect(store.settings.loungeId).toBe('monte-carlo')
    expect(store.settings.coachEnabled).toBe(true)
    expect(store.isCoachSupported).toBe(false)
    expect(store.isCoachActive).toBe(false)
    expect(store.isCardCountingActive).toBe(false)

    // Hint peek stays locked off and no pre-move hints or toast feedback are emitted
    store.toggleHintPeek()
    expect(store.hintPeeked).toBe(false)

    const filler = Array.from({ length: 100 }, (_, i) => makeCard(`mc-${i}`, '7'))
    store.round.shoe = [
      makeCard('mp1', '10'),
      makeCard('md1', '10'),
      makeCard('mp2', '6'),
      makeCard('md2', '7'),
      ...filler
    ]
    store.setBet(100)
    const p = store.deal()
    await vi.runAllTimersAsync()
    await p

    expect(store.activeHintAction).toBeNull()
    store.stand()
    expect(store.coachFeedback).toBeNull()
    await vi.runAllTimersAsync()

    // Returning to Classic Lounge automatically restores Coach features
    store.selectLounge('lounge')
    expect(store.isCoachSupported).toBe(true)
    expect(store.isCoachActive).toBe(true)
    expect(store.isCardCountingActive).toBe(true)
  })
})
