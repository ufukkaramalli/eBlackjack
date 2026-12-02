import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  createDefaultPersistedState,
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  type GameSettings,
  type GameStats,
  type PersistedState,
  type RoundState
} from '@shared/types'
import {
  addBetChip,
  applyRoundToStats,
  canDouble,
  canHit,
  canSplit,
  canStand,
  clearBet,
  createInitialRoundState,
  dealerDrawOne,
  dealerShouldDraw,
  playerDouble,
  playerHit,
  playerSplit,
  playerStand,
  prepareNextBettingPhase,
  resolveInsurance,
  revealDealerHoleCard,
  setBetAmount,
  settleRound,
  startDeal
} from '@shared/engine/blackjack'
import { createShoe } from '@shared/engine/deck'
import { soundManager } from '@renderer/audio/sound'

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export const useGameStore = defineStore('blackjack', () => {
  const settings = ref<GameSettings>({ ...DEFAULT_SETTINGS })
  const stats = ref<GameStats>({ ...DEFAULT_STATS, history: [] })
  const round = ref<RoundState>(
    createInitialRoundState(DEFAULT_SETTINGS.startingBankroll, DEFAULT_SETTINGS)
  )

  const initialized = ref(false)
  const isDealerAnimating = ref(false)
  const shuffleNotice = ref(false)
  let shuffleNoticeTimer: ReturnType<typeof setTimeout> | null = null

  const dealerDelayMs = computed(() => (settings.value.animationSpeed === 'fast' ? 240 : 520))

  const availableBalance = computed(() =>
    round.value.phase === 'betting'
      ? round.value.bankroll - round.value.stagedBet
      : round.value.bankroll
  )

  const canDeal = computed(() => {
    if (isDealerAnimating.value) return false
    if (round.value.phase === 'betting') {
      return round.value.stagedBet > 0 && round.value.stagedBet <= round.value.bankroll
    }
    if (round.value.phase === 'round-over') {
      return round.value.lastBet > 0 && round.value.bankroll >= round.value.lastBet
    }
    return false
  })

  const allowHit = computed(() => !isDealerAnimating.value && canHit(round.value))
  const allowStand = computed(() => !isDealerAnimating.value && canStand(round.value))
  const allowDouble = computed(() => !isDealerAnimating.value && canDouble(round.value))
  const allowSplit = computed(() => !isDealerAnimating.value && canSplit(round.value))

  const insuranceCost = computed(() => {
    const first = round.value.playerHands[0]
    return first ? Math.floor(first.bet / 2) : 0
  })

  const shoePercent = computed(() => {
    if (round.value.shoeSize <= 0) return 100
    return Math.round((round.value.shoe.length / round.value.shoeSize) * 100)
  })

  const winRate = computed(() => {
    const decided = stats.value.wins + stats.value.losses
    if (decided === 0) return 0
    return Math.round((stats.value.wins / decided) * 100)
  })

  function triggerShuffleNotice(): void {
    shuffleNotice.value = true
    if (shuffleNoticeTimer) clearTimeout(shuffleNoticeTimer)
    shuffleNoticeTimer = setTimeout(() => {
      shuffleNotice.value = false
    }, 2600)
  }

  function applyTheme(theme: GameSettings['theme']): void {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme)
    }
  }

  async function persist(): Promise<void> {
    // Only persist settled bankroll outside an active mid-hand wager
    const bankrollToSave =
      round.value.phase === 'betting' || round.value.phase === 'round-over'
        ? round.value.bankroll
        : round.value.bankroll +
          round.value.playerHands.reduce((sum, h) => sum + h.bet, 0) +
          round.value.insuranceBet

    const payload: PersistedState = {
      bankroll: bankrollToSave,
      settings: { ...settings.value },
      stats: {
        ...stats.value,
        history: stats.value.history.map((item) => ({
          ...item,
          outcomes: [...item.outcomes]
        }))
      }
    }

    try {
      await window.blackjackAPI?.saveState(payload)
    } catch (err) {
      console.error('Failed to persist state:', err)
    }
  }

  async function init(): Promise<void> {
    if (initialized.value) return
    let loaded = createDefaultPersistedState()
    try {
      if (window.blackjackAPI) {
        loaded = await window.blackjackAPI.loadState()
      }
    } catch (err) {
      console.error('Failed to load persisted state:', err)
    }

    settings.value = { ...loaded.settings }
    stats.value = { ...loaded.stats, history: [...loaded.stats.history] }
    soundManager.enabled = settings.value.soundEnabled
    applyTheme(settings.value.theme)

    round.value = createInitialRoundState(loaded.bankroll, settings.value)
    initialized.value = true
  }

  function playRoundResultSound(settled: RoundState): void {
    const hasBlackjack = settled.playerHands.some((h) => h.outcome === 'blackjack')
    const hasWin = settled.playerHands.some((h) => h.outcome === 'win')
    const allPush = settled.playerHands.every((h) => h.outcome === 'push')

    if (hasBlackjack) {
      soundManager.playBlackjack()
    } else if (hasWin) {
      soundManager.playWin()
    } else if (allPush) {
      soundManager.playPush()
    } else {
      soundManager.playLose()
    }
  }

  function finalizeSettledRound(settled: RoundState): void {
    round.value = settled
    stats.value = applyRoundToStats(stats.value, settled)
    playRoundResultSound(settled)
    void persist()
  }

  async function runDealerTurn(): Promise<void> {
    if (round.value.phase !== 'dealer-turn' || isDealerAnimating.value) return
    isDealerAnimating.value = true
    try {
      await delay(Math.floor(dealerDelayMs.value * 0.7))
      round.value = revealDealerHoleCard(round.value)
      soundManager.playCard()

      while (dealerShouldDraw(round.value, settings.value)) {
        await delay(dealerDelayMs.value)
        round.value = dealerDrawOne(round.value, settings.value)
        if (round.value.reshuffledThisRound) triggerShuffleNotice()
        soundManager.playCard()
      }

      await delay(Math.floor(dealerDelayMs.value * 0.65))
      const settled = settleRound(round.value)
      finalizeSettledRound(settled)
    } finally {
      isDealerAnimating.value = false
    }
  }

  function addChip(value: number): void {
    if (isDealerAnimating.value) return
    const next = addBetChip(round.value, value)
    if (next !== round.value) {
      round.value = next
      soundManager.playChip()
    }
  }

  function clearStagedBet(): void {
    if (isDealerAnimating.value) return
    if (round.value.phase === 'round-over') {
      round.value = prepareNextBettingPhase(round.value, false)
      return
    }
    round.value = clearBet(round.value)
  }

  function setBet(amount: number): void {
    if (isDealerAnimating.value) return
    const next = setBetAmount(round.value, amount)
    if (next.stagedBet !== round.value.stagedBet) {
      soundManager.playChip()
    }
    round.value = next
  }

  function rebet(): void {
    if (isDealerAnimating.value) return
    if (round.value.lastBet <= 0) return
    setBet(Math.min(round.value.lastBet, round.value.bankroll))
  }

  function doubleStagedBet(): void {
    if (isDealerAnimating.value) return
    const current = round.value.phase === 'round-over' ? round.value.lastBet : round.value.stagedBet
    if (current <= 0) return
    setBet(Math.min(current * 2, round.value.bankroll))
  }

  function allIn(): void {
    if (isDealerAnimating.value) return
    if (round.value.bankroll <= 0) return
    setBet(round.value.bankroll)
  }

  function deal(): void {
    if (!canDeal.value) return
    const next = startDeal(round.value, settings.value)
    if (next === round.value) return

    soundManager.playCard()
    if (next.reshuffledThisRound) {
      triggerShuffleNotice()
    }

    if (next.phase === 'round-over') {
      finalizeSettledRound(next)
    } else {
      round.value = next
    }
  }

  function chooseInsurance(take: boolean): void {
    if (round.value.phase !== 'insurance' || isDealerAnimating.value) return
    if (take) soundManager.playChip()

    const next = resolveInsurance(round.value, take)
    if (next.phase === 'round-over') {
      finalizeSettledRound(next)
    } else {
      round.value = next
    }
  }

  function hit(): void {
    if (!allowHit.value) return
    soundManager.playCard()
    const next = playerHit(round.value, settings.value)
    if (next.reshuffledThisRound && !round.value.reshuffledThisRound) {
      triggerShuffleNotice()
    }
    if (next.phase === 'round-over') {
      finalizeSettledRound(next)
    } else {
      round.value = next
      if (next.phase === 'dealer-turn') {
        void runDealerTurn()
      }
    }
  }

  function stand(): void {
    if (!allowStand.value) return
    const next = playerStand(round.value)
    round.value = next
    if (next.phase === 'dealer-turn') {
      void runDealerTurn()
    }
  }

  function doubleDown(): void {
    if (!allowDouble.value) return
    soundManager.playChip()
    soundManager.playCard()
    const next = playerDouble(round.value, settings.value)
    if (next.phase === 'round-over') {
      finalizeSettledRound(next)
    } else {
      round.value = next
      if (next.phase === 'dealer-turn') {
        void runDealerTurn()
      }
    }
  }

  function split(): void {
    if (!allowSplit.value) return
    soundManager.playChip()
    soundManager.playCard()
    const next = playerSplit(round.value, settings.value)
    round.value = next
    if (next.phase === 'dealer-turn') {
      void runDealerTurn()
    }
  }

  function updateSettings(partial: Partial<GameSettings>): void {
    const prevDecks = settings.value.deckCount
    settings.value = { ...settings.value, ...partial }
    soundManager.enabled = settings.value.soundEnabled
    applyTheme(settings.value.theme)

    if (partial.deckCount && partial.deckCount !== prevDecks) {
      round.value = {
        ...round.value,
        shoe: createShoe(settings.value.deckCount),
        shoeSize: settings.value.deckCount * 52
      }
      triggerShuffleNotice()
    }

    void persist()
  }

  function refillBankroll(): void {
    if (isDealerAnimating.value) return
    const target = settings.value.startingBankroll
    round.value = {
      ...prepareNextBettingPhase(round.value, false),
      bankroll: target,
      message: `Kasa $${target.toLocaleString('en-US')} olarak yenilendi`
    }
    soundManager.playChip()
    void persist()
  }

  function resetStats(): void {
    stats.value = { ...DEFAULT_STATS, history: [] }
    void persist()
  }

  async function resetAll(): Promise<void> {
    if (isDealerAnimating.value) return
    const fresh = window.blackjackAPI
      ? await window.blackjackAPI.resetState()
      : createDefaultPersistedState()
    settings.value = { ...fresh.settings }
    stats.value = { ...fresh.stats, history: [] }
    soundManager.enabled = settings.value.soundEnabled
    applyTheme(settings.value.theme)
    round.value = createInitialRoundState(fresh.bankroll, settings.value)
  }

  return {
    settings,
    stats,
    round,
    initialized,
    isDealerAnimating,
    shuffleNotice,
    availableBalance,
    canDeal,
    allowHit,
    allowStand,
    allowDouble,
    allowSplit,
    insuranceCost,
    shoePercent,
    winRate,
    init,
    addChip,
    clearStagedBet,
    setBet,
    rebet,
    doubleStagedBet,
    allIn,
    deal,
    chooseInsurance,
    hit,
    stand,
    doubleDown,
    split,
    updateSettings,
    refillBankroll,
    resetStats,
    resetAll
  }
})
