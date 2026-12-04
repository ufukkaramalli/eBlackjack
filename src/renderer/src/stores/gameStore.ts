import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  createDefaultPersistedState,
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  type GameSettings,
  type GameStats,
  type PersistedState,
  type RoundState,
  type UpdateState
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

  const appVersion = ref('')
  const updateState = ref<UpdateState | null>(null)
  const isCheckingRequest = ref(false)
  const updateDismissed = ref(false)
  let unsubscribeUpdateState: (() => void) | null = null

  const updateChecking = computed(
    () => isCheckingRequest.value || updateState.value?.status === 'checking'
  )
  const canAutoUpdate = computed(() => updateState.value?.mode === 'auto')
  const hasAvailableUpdate = computed(
    () =>
      updateState.value?.status === 'update-available' &&
      Boolean(updateState.value.latestVersion)
  )
  const isUpdateDownloading = computed(() => updateState.value?.status === 'downloading')
  const isUpdateDownloaded = computed(() => updateState.value?.status === 'downloaded')
  const hasUpdateDownloadError = computed(
    () =>
      updateState.value?.status === 'error' &&
      updateState.value.mode === 'auto' &&
      Boolean(updateState.value.latestVersion)
  )
  const showUpdateBanner = computed(
    () =>
      !updateDismissed.value &&
      (hasAvailableUpdate.value ||
        isUpdateDownloading.value ||
        isUpdateDownloaded.value ||
        hasUpdateDownloadError.value)
  )

  const dealerDelayMs = computed(() => (settings.value.animationSpeed === 'fast' ? 240 : 520))
  const dealStepMs = computed(() => (settings.value.animationSpeed === 'fast' ? 65 : 135))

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
    soundManager.playShuffle()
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

    if (!unsubscribeUpdateState && window.blackjackAPI?.onUpdateStateChange) {
      unsubscribeUpdateState = window.blackjackAPI.onUpdateStateChange(applyIncomingUpdateState)
    }

    await Promise.allSettled([loadAppVersion(), checkForUpdates()])
  }

  function applyIncomingUpdateState(next: UpdateState): void {
    const prevStatus = updateState.value?.status
    updateState.value = next
    if (!appVersion.value && next.currentVersion) {
      appVersion.value = next.currentVersion
    }
    if (
      (next.status === 'downloaded' && prevStatus !== 'downloaded') ||
      (next.status === 'error' &&
        next.mode === 'auto' &&
        Boolean(next.latestVersion) &&
        prevStatus !== 'error')
    ) {
      updateDismissed.value = false
    }
  }

  function cleanupUpdateListener(): void {
    if (unsubscribeUpdateState) {
      unsubscribeUpdateState()
      unsubscribeUpdateState = null
    }
  }

  async function loadAppVersion(): Promise<void> {
    if (!window.blackjackAPI?.getAppVersion) return
    try {
      appVersion.value = await window.blackjackAPI.getAppVersion()
    } catch {
      // Non-fatal: version display simply stays blank if IPC unavailable
    }
  }

  async function checkForUpdates(options?: { resetDismiss?: boolean }): Promise<void> {
    if (updateChecking.value || !window.blackjackAPI?.checkForUpdates) return
    isCheckingRequest.value = true
    if (options?.resetDismiss) {
      updateDismissed.value = false
    }

    try {
      const result = await window.blackjackAPI.checkForUpdates()
      applyIncomingUpdateState(result)
    } catch {
      updateState.value = {
        mode: updateState.value?.mode ?? 'manual',
        status: 'error',
        currentVersion: appVersion.value,
        latestVersion: updateState.value?.latestVersion ?? null,
        releaseUrl: updateState.value?.releaseUrl ?? null,
        releaseName: updateState.value?.releaseName ?? null,
        publishedAt: updateState.value?.publishedAt ?? null,
        downloadPercent: null,
        errorMessage: 'Güncelleme sunucusuna ulaşılamadı'
      }
    } finally {
      isCheckingRequest.value = false
    }
  }

  async function startUpdateDownload(): Promise<void> {
    if (!window.blackjackAPI?.downloadUpdate) return
    updateDismissed.value = false
    try {
      const next = await window.blackjackAPI.downloadUpdate()
      applyIncomingUpdateState(next)
    } catch {
      updateState.value = {
        mode: updateState.value?.mode ?? 'auto',
        status: 'error',
        currentVersion: appVersion.value,
        latestVersion: updateState.value?.latestVersion ?? null,
        releaseUrl: updateState.value?.releaseUrl ?? null,
        releaseName: updateState.value?.releaseName ?? null,
        publishedAt: updateState.value?.publishedAt ?? null,
        downloadPercent: null,
        errorMessage: 'İndirme başarısız oldu'
      }
    }
  }

  async function installUpdateNow(): Promise<void> {
    if (!isUpdateDownloaded.value || !window.blackjackAPI?.installUpdate) return
    try {
      await window.blackjackAPI.installUpdate()
    } catch (err) {
      console.error('Failed to install update:', err)
    }
  }

  function dismissUpdate(): void {
    updateDismissed.value = true
  }

  async function openUpdateDownload(): Promise<void> {
    const url = updateState.value?.releaseUrl
    if (!url || !window.blackjackAPI?.openExternalUrl) return
    try {
      await window.blackjackAPI.openExternalUrl(url)
    } catch (err) {
      console.error('Failed to open release URL:', err)
    }
  }

  function playRoundResultSound(settled: RoundState): void {
    const hasBlackjack = settled.playerHands.some((h) => h.outcome === 'blackjack')
    if (hasBlackjack) {
      soundManager.playBlackjack()
      return
    }

    const totalBet =
      settled.playerHands.reduce((sum, h) => sum + h.bet, 0) + settled.insuranceBet
    const insuranceReturn =
      settled.insuranceOutcome === 'won' ? settled.insuranceBet * 3 : 0
    const totalPayout =
      settled.playerHands.reduce((sum, h) => sum + h.payout, 0) + insuranceReturn
    const net = totalPayout - totalBet

    if (net > 0) {
      soundManager.playWin()
    } else if (net === 0) {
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
      await delay(Math.floor(dealerDelayMs.value * 0.65))
      round.value = revealDealerHoleCard(round.value)
      soundManager.playFlip()

      while (dealerShouldDraw(round.value, settings.value)) {
        await delay(dealerDelayMs.value)
        const prevReshuffled = round.value.reshuffledThisRound
        round.value = dealerDrawOne(round.value, settings.value)
        if (round.value.reshuffledThisRound && !prevReshuffled) triggerShuffleNotice()
        soundManager.playCard()
      }

      await delay(Math.floor(dealerDelayMs.value * 0.6))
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
    if (round.value.stagedBet > 0) {
      soundManager.playChip(0, 0.65)
    }
    round.value = clearBet(round.value)
  }

  function setBet(amount: number, cascade = false): void {
    if (isDealerAnimating.value) return
    const next = setBetAmount(round.value, amount)
    if (next.stagedBet !== round.value.stagedBet) {
      if (cascade) {
        soundManager.playChipCascade(3)
      } else {
        soundManager.playChip()
      }
    }
    round.value = next
  }

  function rebet(): void {
    if (isDealerAnimating.value) return
    if (round.value.lastBet <= 0) return
    setBet(Math.min(round.value.lastBet, round.value.bankroll), true)
  }

  function doubleStagedBet(): void {
    if (isDealerAnimating.value) return
    const current = round.value.phase === 'round-over' ? round.value.lastBet : round.value.stagedBet
    if (current <= 0) return
    setBet(Math.min(current * 2, round.value.bankroll), true)
  }

  function allIn(): void {
    if (isDealerAnimating.value) return
    if (round.value.bankroll <= 0) return
    setBet(round.value.bankroll, true)
  }

  async function deal(): Promise<void> {
    if (!canDeal.value) return
    const preDealBankroll = round.value.bankroll
    const next = startDeal(round.value, settings.value)
    if (next === round.value) return

    isDealerAnimating.value = true
    try {
      if (next.reshuffledThisRound) {
        triggerShuffleNotice()
        await delay(dealStepMs.value * 2)
      }

      const finalHand = next.playerHands[0]
      const [p1, p2] = finalHand.cards
      const [d1, d2Final] = next.dealerCards
      const d2Hidden = { ...d2Final, faceUp: false }

      const activeBet = finalHand.bet
      const workingBankroll = preDealBankroll - activeBet

      const stagedHand = (cards: typeof finalHand.cards) => ({
        ...finalHand,
        cards,
        outcome: 'pending' as const,
        payout: 0,
        isStood: false
      })

      const baseFrame: RoundState = {
        ...next,
        phase: 'player-turn',
        bankroll: workingBankroll,
        insuranceBet: 0,
        insuranceOutcome: 'none',
        message: 'Kartlar dağıtılıyor...',
        dealerCards: [],
        playerHands: [stagedHand([p1])]
      }

      // 1. Player's first card
      round.value = baseFrame
      soundManager.playCard()
      await delay(dealStepMs.value)

      // 2. Dealer's upcard
      round.value = {
        ...baseFrame,
        dealerCards: [d1]
      }
      soundManager.playCard()
      await delay(dealStepMs.value)

      // 3. Player's second card
      round.value = {
        ...baseFrame,
        dealerCards: [d1],
        playerHands: [stagedHand([p1, p2])]
      }
      soundManager.playCard()
      await delay(dealStepMs.value)

      // 4. Dealer's hole card (face down)
      round.value = {
        ...baseFrame,
        dealerCards: [d1, d2Hidden],
        playerHands: [stagedHand([p1, p2])]
      }
      soundManager.playCard()

      if (next.phase === 'round-over') {
        // Natural Blackjack reveal with brief suspense
        await delay(dealStepMs.value * 2)
        soundManager.playFlip()
        finalizeSettledRound(next)
      } else {
        round.value = next
      }
    } finally {
      isDealerAnimating.value = false
    }
  }

  function chooseInsurance(take: boolean): void {
    if (round.value.phase !== 'insurance' || isDealerAnimating.value) return
    if (take) soundManager.playChip()

    const next = resolveInsurance(round.value, take)
    if (next.phase === 'round-over') {
      soundManager.playFlip()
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
    soundManager.playChipCascade(2)
    soundManager.playCard(0.08)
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
    soundManager.playChipCascade(2)
    soundManager.playCard(0.06)
    soundManager.playCard(0.16)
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
    soundManager.playChipCascade(4)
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
    appVersion,
    updateState,
    updateChecking,
    updateDismissed,
    canAutoUpdate,
    hasAvailableUpdate,
    isUpdateDownloading,
    isUpdateDownloaded,
    hasUpdateDownloadError,
    showUpdateBanner,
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
    resetAll,
    checkForUpdates,
    startUpdateDownload,
    installUpdateNow,
    cleanupUpdateListener,
    dismissUpdate,
    openUpdateDownload
  }
})
