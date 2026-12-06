import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  createDefaultPersistedState,
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  DEFAULT_STRATEGY_STATS,
  type AiSeatState,
  type BadgeId,
  type GameSettings,
  type GameStats,
  type LoungeId,
  type PersistedState,
  type RoundState,
  type SideBetType,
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
  emptySideBets,
  playerDouble,
  playerHit,
  playerSplit,
  playerStand,
  prepareNextBettingPhase,
  resolveInsurance,
  revealDealerHoleCard,
  setBetAmount,
  settleRound,
  startDeal,
  sumSideBets
} from '@shared/engine/blackjack'
import { evaluateBadgeUnlocks } from '@shared/engine/challenges'
import { computeUnlockedLounges, getLoungeDefinition } from '@shared/engine/lounges'
import { createShoe, drawFromShoe } from '@shared/engine/deck'
import { evaluateHand } from '@shared/engine/hand'
import { createIdleAiSeats, decideAiAction, settleAiSeat } from '@shared/engine/tablemates'
import { computeHiLoSnapshot, updateRunningCountFromVisibleCards } from '@shared/engine/counting'
import { t, type Locale } from '@shared/i18n'
import {
  getBasicStrategyAdvice,
  getInsuranceAdvice,
  getStrategyActionLabel,
  type StrategyAction,
  type StrategyAdvice
} from '@shared/engine/strategy'
import { soundManager } from '@renderer/audio/sound'

export interface CoachFeedback {
  id: number
  isCorrect: boolean
  chosenLabel: string
  recommendedLabel: string
  handSummary: string
  dealerLabel: string
  reason: string
  streak: number
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export const useGameStore = defineStore('blackjack', () => {
  const settings = ref<GameSettings>({ ...DEFAULT_SETTINGS })
  const stats = ref<GameStats>({
    ...DEFAULT_STATS,
    unlockedLounges: [...DEFAULT_STATS.unlockedLounges],
    unlockedBadges: [...DEFAULT_STATS.unlockedBadges],
    history: [],
    strategy: {
      ...DEFAULT_STRATEGY_STATS,
      mistakesByCategory: { ...DEFAULT_STRATEGY_STATS.mistakesByCategory }
    }
  })
  const round = ref<RoundState>(
    createInitialRoundState(DEFAULT_SETTINGS.startingBankroll, DEFAULT_SETTINGS)
  )

  const initialized = ref(false)
  const currentView = ref<'lobby' | 'table'>('lobby')
  const isDealerAnimating = ref(false)
  const shuffleNotice = ref(false)
  let shuffleNoticeTimer: ReturnType<typeof setTimeout> | null = null

  const unlockNotice = ref<{ kind: 'lounge' | 'badge'; id: LoungeId | BadgeId } | null>(null)
  let unlockNoticeTimer: ReturnType<typeof setTimeout> | null = null

  const runningCount = ref(0)
  const countedCardIds = new Set<string>()
  const aiSeats = ref<AiSeatState[]>(createIdleAiSeats(DEFAULT_SETTINGS.loungeId))
  const coachFeedback = ref<CoachFeedback | null>(null)
  const hintPeeked = ref(false)
  let coachFeedbackTimer: ReturnType<typeof setTimeout> | null = null
  let coachFeedbackUid = 0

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

  const dealerDelayMs = computed(() => (settings.value.animationSpeed === 'fast' ? 270 : 560))
  const dealStepMs = computed(() => (settings.value.animationSpeed === 'fast' ? 105 : 230))
  const shufflePauseMs = computed(() => (settings.value.animationSpeed === 'fast' ? 260 : 580))

  const activeLounge = computed(() => getLoungeDefinition(settings.value.loungeId))
  const isCoachSupported = computed(() => activeLounge.value.coachAllowed)
  const isCoachActive = computed(() => activeLounge.value.coachAllowed)
  const isCardCountingActive = computed(() => activeLounge.value.coachAllowed)
  const canLeaveTable = computed(
    () =>
      !isDealerAnimating.value &&
      (round.value.phase === 'betting' || round.value.phase === 'round-over')
  )
  const unlockedLounges = computed(() => computeUnlockedLounges(round.value.bankroll, stats.value))
  const loungeChips = computed(() => activeLounge.value.chips)

  const totalStagedSideBets = computed(() => sumSideBets(round.value.stagedSideBets))
  const totalStagedWager = computed(() => round.value.stagedBet + totalStagedSideBets.value)

  const availableBalance = computed(() =>
    round.value.phase === 'betting'
      ? Math.max(0, round.value.bankroll - totalStagedWager.value)
      : round.value.bankroll
  )

  const canDeal = computed(() => {
    if (isDealerAnimating.value) return false
    const { minBet, maxBet } = activeLounge.value
    if (round.value.phase === 'betting') {
      return (
        round.value.stagedBet >= minBet &&
        round.value.stagedBet <= maxBet &&
        totalStagedWager.value <= round.value.bankroll
      )
    }
    if (round.value.phase === 'round-over') {
      return (
        round.value.lastBet >= minBet &&
        round.value.lastBet <= maxBet &&
        round.value.bankroll >= round.value.lastBet
      )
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

  const hiLo = computed(() =>
    computeHiLoSnapshot(runningCount.value, round.value.shoe.length, settings.value.locale)
  )

  const tableStatusMessage = computed(() => {
    if (round.value.messageKey) {
      return t(settings.value.locale, round.value.messageKey, round.value.messageParams)
    }
    return round.value.message
  })

  const currentAdvice = computed<StrategyAdvice | null>(() => {
    if (isDealerAnimating.value) return null
    if (round.value.phase === 'insurance') {
      return getInsuranceAdvice({
        cardCountingEnabled: isCardCountingActive.value,
        trueCount: hiLo.value.trueCount,
        locale: settings.value.locale
      })
    }
    if (round.value.phase !== 'player-turn') return null

    const hand = round.value.playerHands[round.value.activeHandIndex]
    const dealerUpcard = round.value.dealerCards.find((c) => c.faceUp)
    if (!hand || !dealerUpcard || hand.isStood || hand.isSplitAces) return null

    return getBasicStrategyAdvice({
      playerCards: hand.cards,
      dealerUpcard,
      canDouble: allowDouble.value,
      canSplit: allowSplit.value,
      dealerHitsSoft17: settings.value.dealerHitsSoft17,
      deckCount: settings.value.deckCount,
      locale: settings.value.locale
    })
  })

  const activeHintAction = computed<StrategyAction | null>(() => {
    if (!isCoachActive.value || (!settings.value.showMoveHints && !hintPeeked.value)) return null
    return currentAdvice.value?.action ?? null
  })

  const strategyAccuracy = computed<number | null>(() => {
    const { decisions, correct } = stats.value.strategy
    if (decisions === 0) return null
    return Math.round((correct / decisions) * 100)
  })

  const bankrollSeries = computed<number[]>(() => {
    const chronological = [...stats.value.history].reverse()
    if (chronological.length === 0) return []

    const afterValues: number[] = new Array(chronological.length)
    let rollingEnd = availableBalance.value
    for (let i = chronological.length - 1; i >= 0; i--) {
      const item = chronological[i]
      const after = typeof item.bankrollAfter === 'number' ? item.bankrollAfter : rollingEnd
      afterValues[i] = after
      rollingEnd = after - item.net
    }

    const initialBefore = afterValues[0] - chronological[0].net
    return [initialBefore, ...afterValues]
  })

  function resetCardCount(): void {
    countedCardIds.clear()
    runningCount.value = 0
  }

  function resetAiSeats(): void {
    aiSeats.value = createIdleAiSeats(settings.value.loungeId)
  }

  function syncCountFromState(state: RoundState): void {
    const res = updateRunningCountFromVisibleCards(runningCount.value, countedCardIds, [
      ...state.dealerCards,
      ...state.playerHands.flatMap((h) => h.cards),
      ...aiSeats.value.flatMap((s) => s.cards)
    ])
    runningCount.value = res.runningCount
  }

  function clearCoachFeedback(): void {
    if (coachFeedbackTimer) {
      clearTimeout(coachFeedbackTimer)
      coachFeedbackTimer = null
    }
    coachFeedback.value = null
    hintPeeked.value = false
  }

  function evaluatePlayerDecision(chosen: StrategyAction): void {
    const advice = currentAdvice.value
    hintPeeked.value = false
    if (!advice) return

    const isCorrect = chosen === advice.action
    const prevStrategy = stats.value.strategy
    const nextStreak = isCorrect ? prevStrategy.currentStreak + 1 : 0
    const nextMistakes = { ...prevStrategy.mistakesByCategory }
    if (!isCorrect) {
      nextMistakes[advice.category] += 1
    }

    stats.value = {
      ...stats.value,
      strategy: {
        decisions: prevStrategy.decisions + 1,
        correct: prevStrategy.correct + (isCorrect ? 1 : 0),
        currentStreak: nextStreak,
        bestStreak: Math.max(prevStrategy.bestStreak, nextStreak),
        mistakesByCategory: nextMistakes
      }
    }

    refreshProgression(round.value.bankroll)

    if (!isCoachActive.value) return

    coachFeedbackUid += 1
    coachFeedback.value = {
      id: coachFeedbackUid,
      isCorrect,
      chosenLabel: getStrategyActionLabel(chosen, settings.value.locale),
      recommendedLabel: advice.label,
      handSummary: advice.handLabel,
      dealerLabel: advice.dealerLabel,
      reason: advice.reason,
      streak: nextStreak
    }

    if (coachFeedbackTimer) clearTimeout(coachFeedbackTimer)
    coachFeedbackTimer = setTimeout(() => {
      coachFeedback.value = null
      coachFeedbackTimer = null
    }, 5000)
  }

  function showUnlockNotice(kind: 'lounge' | 'badge', id: LoungeId | BadgeId): void {
    unlockNotice.value = { kind, id }
    soundManager.playUnlockFanfare()
    if (unlockNoticeTimer) clearTimeout(unlockNoticeTimer)
    unlockNoticeTimer = setTimeout(() => {
      unlockNotice.value = null
      unlockNoticeTimer = null
    }, 5000)
  }

  function clearUnlockNotice(): void {
    if (unlockNoticeTimer) {
      clearTimeout(unlockNoticeTimer)
      unlockNoticeTimer = null
    }
    unlockNotice.value = null
  }

  function refreshProgression(bankroll: number): void {
    const prevLounges = new Set(stats.value.unlockedLounges)
    const nextLounges = computeUnlockedLounges(bankroll, stats.value)
    const newlyUnlockedLounges = nextLounges.filter((id) => !prevLounges.has(id))

    const badgeEval = evaluateBadgeUnlocks(
      {
        ...stats.value,
        unlockedLounges: nextLounges
      },
      bankroll
    )

    if (newlyUnlockedLounges.length > 0 || badgeEval.newlyUnlocked.length > 0) {
      stats.value = {
        ...stats.value,
        unlockedLounges: nextLounges,
        unlockedBadges: badgeEval.unlockedBadges
      }
      if (newlyUnlockedLounges.length > 0) {
        showUnlockNotice('lounge', newlyUnlockedLounges[0])
      } else {
        showUnlockNotice('badge', badgeEval.newlyUnlocked[0])
      }
    } else if (nextLounges.length !== stats.value.unlockedLounges.length) {
      stats.value = {
        ...stats.value,
        unlockedLounges: nextLounges
      }
    }
  }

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

  function applyLocale(locale: Locale): void {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale
    }
  }

  function applyAnimationSpeed(speed: GameSettings['animationSpeed']): void {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-speed', speed)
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
        byLounge: { ...(stats.value.byLounge ?? {}) },
        history: stats.value.history.map((item) => ({
          ...item,
          outcomes: [...item.outcomes]
        })),
        strategy: {
          ...stats.value.strategy,
          mistakesByCategory: { ...stats.value.strategy.mistakesByCategory }
        }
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
    stats.value = {
      ...loaded.stats,
      byLounge: { ...(loaded.stats.byLounge ?? {}) },
      history: [...loaded.stats.history],
      strategy: {
        ...DEFAULT_STRATEGY_STATS,
        ...(loaded.stats.strategy ?? {}),
        mistakesByCategory: {
          ...DEFAULT_STRATEGY_STATS.mistakesByCategory,
          ...(loaded.stats.strategy?.mistakesByCategory ?? {})
        }
      }
    }
    soundManager.enabled = settings.value.soundEnabled
    soundManager.ambienceEnabled = settings.value.ambienceEnabled
    applyTheme(settings.value.theme)
    applyLocale(settings.value.locale)
    applyAnimationSpeed(settings.value.animationSpeed)

    round.value = createInitialRoundState(loaded.bankroll, settings.value)
    resetAiSeats()
    resetCardCount()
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
        latestVersion: null,
        releaseUrl: null,
        releaseName: null,
        publishedAt: null,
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
    if (settings.value.aiTablematesEnabled && aiSeats.value.some((s) => s.cards.length > 0)) {
      aiSeats.value = aiSeats.value.map((s) =>
        s.cards.length > 0 ? settleAiSeat(s, settled.dealerCards) : s
      )
    }
    round.value = settled
    stats.value = applyRoundToStats(stats.value, settled, settings.value.loungeId)
    refreshProgression(settled.bankroll)
    playRoundResultSound(settled)
    void persist()
  }

  async function runAiTablemateTurns(): Promise<boolean> {
    if (!settings.value.aiTablematesEnabled || !aiSeats.value.some((s) => s.cards.length > 0)) {
      return false
    }
    const dealerUpcard =
      round.value.dealerCards.find((c) => c.faceUp) ?? round.value.dealerCards[0]
    if (!dealerUpcard) return false

    let anyActed = false

    for (let idx = 0; idx < aiSeats.value.length; idx++) {
      const seat = aiSeats.value[idx]
      if (seat.cards.length === 0) continue

      const initialEval = evaluateHand(seat.cards, { countHidden: true })
      if (initialEval.isBlackjack) {
        aiSeats.value[idx] = { ...seat, isActive: false, lastActionKey: 'ai.action.blackjack' }
        continue
      }

      anyActed = true
      aiSeats.value[idx] = { ...seat, isActive: true }
      await delay(Math.floor(dealerDelayMs.value * 0.28))

      while (true) {
        const cur = aiSeats.value[idx]
        const curEval = evaluateHand(cur.cards, { countHidden: true })
        if (curEval.isBust || curEval.total >= 21) break

        const action = decideAiAction(
          cur.cards,
          dealerUpcard,
          cur.profile.style,
          cur.cards.length === 2,
          settings.value.dealerHitsSoft17,
          settings.value.deckCount
        )

        if (action === 'stand') {
          aiSeats.value[idx] = { ...cur, lastActionKey: 'ai.action.stand' }
          await delay(Math.floor(dealerDelayMs.value * 0.4))
          break
        }

        const drawRes = drawFromShoe(round.value.shoe, settings.value.deckCount, true)
        round.value = {
          ...round.value,
          shoe: drawRes.shoe
        }
        if (drawRes.reshuffled) {
          resetCardCount()
          triggerShuffleNotice()
        }

        const nextCards = [...cur.cards, drawRes.card]
        const nextEval = evaluateHand(nextCards, { countHidden: true })

        if (action === 'double') {
          aiSeats.value[idx] = {
            ...cur,
            bet: cur.bet * 2,
            isDoubled: true,
            cards: nextCards,
            lastActionKey: nextEval.isBust ? 'ai.action.bust' : 'ai.action.double'
          }
          soundManager.playCard()
          syncCountFromState(round.value)
          await delay(Math.floor(dealerDelayMs.value * 0.68))
          break
        }

        aiSeats.value[idx] = {
          ...cur,
          cards: nextCards,
          lastActionKey: nextEval.isBust ? 'ai.action.bust' : 'ai.action.hit'
        }
        soundManager.playCard()
        syncCountFromState(round.value)
        await delay(Math.floor(dealerDelayMs.value * 0.68))
      }

      aiSeats.value[idx] = { ...aiSeats.value[idx], isActive: false }
    }

    return anyActed
  }

  async function runDealerTurn(): Promise<void> {
    if (round.value.phase !== 'dealer-turn' || isDealerAnimating.value) return
    isDealerAnimating.value = true
    try {
      await delay(Math.floor(dealerDelayMs.value * 0.42))
      const aiActed = await runAiTablemateTurns()
      if (aiActed) {
        await delay(Math.floor(dealerDelayMs.value * 0.48))
      }

      round.value = revealDealerHoleCard(round.value)
      syncCountFromState(round.value)
      soundManager.playFlip()

      while (dealerShouldDraw(round.value, settings.value)) {
        await delay(dealerDelayMs.value)
        const prevReshuffled = round.value.reshuffledThisRound
        round.value = dealerDrawOne(round.value, settings.value)
        if (round.value.reshuffledThisRound && !prevReshuffled) {
          resetCardCount()
          triggerShuffleNotice()
        }
        syncCountFromState(round.value)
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
    const wasRoundOver = round.value.phase === 'round-over'
    const next = addBetChip(round.value, value)
    if (next !== round.value) {
      if (wasRoundOver) resetAiSeats()
      round.value = next
      soundManager.playChip()
      soundManager.syncLoungeAmbience(settings.value.loungeId)
    }
  }

  function addSideBet(type: SideBetType, amount?: number): void {
    if (isDealerAnimating.value) return
    if (round.value.phase !== 'betting' && round.value.phase !== 'round-over') return

    const wasRoundOver = round.value.phase === 'round-over'
    const base = wasRoundOver
      ? prepareNextBettingPhase(round.value, true)
      : round.value
    const step = amount ?? activeLounge.value.chips[0]
    const current = base.stagedSideBets[type]
    const remainingForBet =
      base.bankroll - base.stagedBet - sumSideBets(base.stagedSideBets)
    if (step <= 0 || remainingForBet < step) return
    if (current + step > activeLounge.value.maxSideBet) return

    if (wasRoundOver) resetAiSeats()
    round.value = {
      ...base,
      stagedSideBets: {
        ...base.stagedSideBets,
        [type]: current + step
      }
    }
    soundManager.playChip()
    soundManager.syncLoungeAmbience(settings.value.loungeId)
  }

  function clearSideBet(type: SideBetType): void {
    if (isDealerAnimating.value) return
    if (round.value.phase !== 'betting' && round.value.phase !== 'round-over') return
    if (round.value.stagedSideBets[type] <= 0) return
    soundManager.playChip(0, 0.65)
    round.value = {
      ...round.value,
      stagedSideBets: {
        ...round.value.stagedSideBets,
        [type]: 0
      }
    }
  }

  function clearAllSideBets(): void {
    if (isDealerAnimating.value) return
    if (sumSideBets(round.value.stagedSideBets) <= 0) return
    soundManager.playChip(0, 0.65)
    round.value = {
      ...round.value,
      stagedSideBets: emptySideBets()
    }
  }

  function clearStagedBet(): void {
    if (isDealerAnimating.value) return
    if (round.value.phase === 'round-over') {
      round.value = prepareNextBettingPhase(round.value, false)
      resetAiSeats()
      return
    }
    if (round.value.stagedBet > 0) {
      soundManager.playChip(0, 0.65)
    }
    round.value = clearBet(round.value)
  }

  function setBet(amount: number, cascade = false): void {
    if (isDealerAnimating.value) return
    const wasRoundOver = round.value.phase === 'round-over'
    const next = setBetAmount(round.value, amount)
    if (wasRoundOver && next !== round.value) resetAiSeats()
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
    clearCoachFeedback()
    resetAiSeats()
    const preDealBankroll = round.value.bankroll
    const next = startDeal(round.value, settings.value)
    if (next === round.value) return

    isDealerAnimating.value = true
    try {
      if (next.reshuffledThisRound) {
        resetCardCount()
        triggerShuffleNotice()
        await delay(shufflePauseMs.value)
      }

      const finalHand = next.playerHands[0]
      const [p1, p2] = finalHand.cards
      const [d1, d2Final] = next.dealerCards
      const d2Hidden = { ...d2Final, faceUp: false }

      const activeBet = finalHand.bet
      const sideBetTotal = sumSideBets(next.lastSideBets)
      const sideBetPayout = next.sideBetResults.reduce((sum, s) => sum + s.payout, 0)
      const dealingBankroll = preDealBankroll - activeBet - sideBetTotal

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
        bankroll: dealingBankroll,
        insuranceBet: 0,
        insuranceOutcome: 'none',
        sideBetResults: [],
        message: t(settings.value.locale, 'engine.dealing'),
        messageKey: 'engine.dealing',
        messageParams: undefined,
        dealerCards: [],
        playerHands: [stagedHand([p1])]
      }

      // 1. Player's first card
      round.value = baseFrame
      syncCountFromState(round.value)
      soundManager.playCard()
      soundManager.syncLoungeAmbience(settings.value.loungeId)
      await delay(dealStepMs.value)

      // 2. Dealer's upcard
      round.value = {
        ...baseFrame,
        dealerCards: [d1]
      }
      syncCountFromState(round.value)
      soundManager.playCard()
      await delay(dealStepMs.value)

      // 3. Player's second card (side bets resolve cleanly as upcards complete)
      const postSideBetFrame: RoundState = {
        ...baseFrame,
        bankroll: dealingBankroll + sideBetPayout,
        sideBetResults: next.sideBetResults,
        dealerCards: [d1],
        playerHands: [stagedHand([p1, p2])]
      }
      round.value = postSideBetFrame
      syncCountFromState(round.value)
      soundManager.playCard()
      if (sideBetPayout > 0) {
        const topMult = Math.max(...next.sideBetResults.filter((s) => s.won).map((s) => s.multiplier))
        soundManager.playSideBetWin(topMult)
      }
      await delay(dealStepMs.value)

      // 4. Dealer's hole card (face down)
      round.value = {
        ...postSideBetFrame,
        dealerCards: [d1, d2Hidden]
      }
      syncCountFromState(round.value)
      soundManager.playCard()

      let activeShoe = next.shoe
      if (settings.value.aiTablematesEnabled) {
        for (let idx = 0; idx < aiSeats.value.length; idx++) {
          const cardsDrawn: typeof finalHand.cards = []
          for (let c = 0; c < 2; c++) {
            await delay(Math.floor(dealStepMs.value * 0.7))
            const drawRes = drawFromShoe(activeShoe, settings.value.deckCount, true)
            activeShoe = drawRes.shoe
            if (drawRes.reshuffled) {
              resetCardCount()
              triggerShuffleNotice()
            }
            cardsDrawn.push(drawRes.card)
            const seatEval = evaluateHand(cardsDrawn, { countHidden: true })
            aiSeats.value[idx] = {
              ...aiSeats.value[idx],
              cards: [...cardsDrawn],
              lastActionKey:
                cardsDrawn.length === 2 && seatEval.isBlackjack
                  ? 'ai.action.blackjack'
                  : 'ai.action.waiting'
            }
            round.value = {
              ...round.value,
              shoe: activeShoe
            }
            syncCountFromState(round.value)
            soundManager.playCard()
          }
        }
      }

      const nextSynced: RoundState = {
        ...next,
        shoe: activeShoe
      }

      if (nextSynced.phase === 'round-over') {
        // Natural Blackjack reveal with brief suspense
        await delay(Math.floor(dealStepMs.value * 1.6))
        soundManager.playFlip()
        syncCountFromState(nextSynced)
        finalizeSettledRound(nextSynced)
      } else {
        round.value = nextSynced
        syncCountFromState(nextSynced)
      }
    } finally {
      isDealerAnimating.value = false
    }
  }

  function chooseInsurance(take: boolean): void {
    if (round.value.phase !== 'insurance' || isDealerAnimating.value) return
    evaluatePlayerDecision(take ? 'take-insurance' : 'decline-insurance')
    if (take) soundManager.playChip()

    const next = resolveInsurance(round.value, take)
    if (next.phase === 'round-over') {
      soundManager.playFlip()
      syncCountFromState(next)
      finalizeSettledRound(next)
    } else {
      round.value = next
      syncCountFromState(next)
    }
  }

  function hit(): void {
    if (!allowHit.value) return
    evaluatePlayerDecision('hit')
    soundManager.playCard()
    const next = playerHit(round.value, settings.value)
    if (next.reshuffledThisRound && !round.value.reshuffledThisRound) {
      resetCardCount()
      triggerShuffleNotice()
    }
    syncCountFromState(next)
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
    evaluatePlayerDecision('stand')
    soundManager.playTableKnock()
    const next = playerStand(round.value)
    round.value = next
    if (next.phase === 'dealer-turn') {
      void runDealerTurn()
    }
  }

  function doubleDown(): void {
    if (!allowDouble.value) return
    evaluatePlayerDecision('double')
    soundManager.playChipCascade(2)
    soundManager.playCard(0.08)
    const next = playerDouble(round.value, settings.value)
    if (next.reshuffledThisRound && !round.value.reshuffledThisRound) {
      resetCardCount()
      triggerShuffleNotice()
    }
    syncCountFromState(next)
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
    evaluatePlayerDecision('split')
    soundManager.playChipCascade(2)
    soundManager.playCard(0.06)
    soundManager.playCard(0.16)
    const next = playerSplit(round.value, settings.value)
    if (next.reshuffledThisRound && !round.value.reshuffledThisRound) {
      resetCardCount()
      triggerShuffleNotice()
    }
    syncCountFromState(next)
    round.value = next
    if (next.phase === 'dealer-turn') {
      void runDealerTurn()
    }
  }

  function updateSettings(partial: Partial<GameSettings>): void {
    const prevDecks = settings.value.deckCount
    settings.value = { ...settings.value, ...partial }
    soundManager.enabled = settings.value.soundEnabled
    soundManager.ambienceEnabled = settings.value.ambienceEnabled
    applyTheme(settings.value.theme)
    applyLocale(settings.value.locale)
    applyAnimationSpeed(settings.value.animationSpeed)

    if (!settings.value.soundEnabled || !settings.value.ambienceEnabled) {
      soundManager.stopAmbience()
    } else if (
      partial.ambienceEnabled === true ||
      partial.soundEnabled === true ||
      partial.loungeId !== undefined
    ) {
      soundManager.syncLoungeAmbience(settings.value.loungeId)
    }

    if (partial.deckCount && partial.deckCount !== prevDecks) {
      round.value = {
        ...round.value,
        shoe: createShoe(settings.value.deckCount),
        shoeSize: settings.value.deckCount * 52
      }
      resetCardCount()
      triggerShuffleNotice()
    }

    if (partial.coachEnabled === false) {
      clearCoachFeedback()
    }

    if (partial.aiTablematesEnabled === false) {
      resetAiSeats()
    }

    void persist()
  }

  function selectLounge(id: LoungeId): void {
    if (isDealerAnimating.value) return
    if (round.value.phase !== 'betting' && round.value.phase !== 'round-over') return
    if (!unlockedLounges.value.includes(id)) return

    const def = getLoungeDefinition(id)
    if (round.value.phase === 'round-over') {
      round.value = prepareNextBettingPhase(round.value, false)
    } else if (
      round.value.stagedBet > def.maxBet ||
      (round.value.stagedBet > 0 && round.value.stagedBet < def.minBet)
    ) {
      round.value = clearBet(round.value)
    }

    updateSettings({
      loungeId: id,
      theme: def.recommendedTheme,
      deckCount: def.defaultDeckCount,
      dealerHitsSoft17: def.defaultDealerHitsSoft17
    })
    clearCoachFeedback()
    resetAiSeats()
  }

  function toggleAmbience(): void {
    updateSettings({ ambienceEnabled: !settings.value.ambienceEnabled })
  }

  function toggleAiTablemates(): void {
    updateSettings({ aiTablematesEnabled: !settings.value.aiTablematesEnabled })
  }

  function enterLounge(id: LoungeId): void {
    if (isDealerAnimating.value) return
    if (!unlockedLounges.value.includes(id)) return
    selectLounge(id)
    soundManager.playChip()
    soundManager.syncLoungeAmbience(id)
    currentView.value = 'table'
  }

  function leaveTable(): void {
    if (!canLeaveTable.value) return
    round.value = prepareNextBettingPhase(round.value, false)
    resetAiSeats()
    clearCoachFeedback()
    soundManager.stopAmbience()
    currentView.value = 'lobby'
  }

  function toggleCoach(): void {
    updateSettings({ coachEnabled: !settings.value.coachEnabled })
  }

  function toggleHideCountValues(): void {
    updateSettings({ hideCountValues: !settings.value.hideCountValues })
  }

  function toggleHintPeek(): void {
    if (!isCoachActive.value) return
    hintPeeked.value = !hintPeeked.value
  }

  function toggleAutoHints(): void {
    if (!isCoachActive.value) return
    const next = !settings.value.showMoveHints
    updateSettings({ showMoveHints: next })
    if (!next) {
      hintPeeked.value = false
    }
  }

  function refillBankroll(): void {
    if (isDealerAnimating.value) return
    const target = settings.value.startingBankroll
    const amount = target.toLocaleString('en-US')
    round.value = {
      ...prepareNextBettingPhase(round.value, false),
      bankroll: target,
      message: t(settings.value.locale, 'engine.bankrollRefilled', { amount }),
      messageKey: 'engine.bankrollRefilled',
      messageParams: { amount }
    }
    soundManager.playChipCascade(4)
    resetAiSeats()
    void persist()
  }

  function resetStats(): void {
    stats.value = {
      ...DEFAULT_STATS,
      byLounge: {},
      history: [],
      strategy: {
        ...DEFAULT_STRATEGY_STATS,
        mistakesByCategory: { ...DEFAULT_STRATEGY_STATS.mistakesByCategory }
      }
    }
    void persist()
  }

  async function resetAll(): Promise<void> {
    if (isDealerAnimating.value) return
    const fresh = window.blackjackAPI
      ? await window.blackjackAPI.resetState()
      : createDefaultPersistedState()
    settings.value = { ...fresh.settings }
    stats.value = {
      ...fresh.stats,
      byLounge: { ...(fresh.stats.byLounge ?? {}) },
      history: [],
      strategy: {
        ...DEFAULT_STRATEGY_STATS,
        ...(fresh.stats.strategy ?? {}),
        mistakesByCategory: {
          ...DEFAULT_STRATEGY_STATS.mistakesByCategory,
          ...(fresh.stats.strategy?.mistakesByCategory ?? {})
        }
      }
    }
    soundManager.enabled = settings.value.soundEnabled
    soundManager.ambienceEnabled = settings.value.ambienceEnabled
    soundManager.stopAmbience()
    applyTheme(settings.value.theme)
    applyLocale(settings.value.locale)
    applyAnimationSpeed(settings.value.animationSpeed)
    round.value = createInitialRoundState(fresh.bankroll, settings.value)
    resetAiSeats()
    resetCardCount()
    clearCoachFeedback()
    clearUnlockNotice()
  }

  return {
    settings,
    stats,
    round,
    initialized,
    currentView,
    canLeaveTable,
    isDealerAnimating,
    shuffleNotice,
    unlockNotice,
    activeLounge,
    isCoachSupported,
    isCoachActive,
    isCardCountingActive,
    unlockedLounges,
    loungeChips,
    totalStagedSideBets,
    totalStagedWager,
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
    runningCount,
    aiSeats,
    coachFeedback,
    hintPeeked,
    hiLo,
    tableStatusMessage,
    currentAdvice,
    activeHintAction,
    strategyAccuracy,
    bankrollSeries,
    init,
    toggleCoach,
    toggleHideCountValues,
    toggleHintPeek,
    toggleAutoHints,
    toggleAmbience,
    toggleAiTablemates,
    enterLounge,
    leaveTable,
    selectLounge,
    clearUnlockNotice,
    addChip,
    addSideBet,
    clearSideBet,
    clearAllSideBets,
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
