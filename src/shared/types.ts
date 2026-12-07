import type { Locale, TranslationKey } from './i18n'

export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs'

export type Rank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K'

export interface Card {
  id: string
  suit: Suit
  rank: Rank
  faceUp: boolean
}

export type HandOutcome = 'pending' | 'blackjack' | 'win' | 'lose' | 'bust' | 'push'

export interface HandEvaluation {
  total: number
  hardTotal: number
  isSoft: boolean
  isBlackjack: boolean
  isBust: boolean
  canSplit: boolean
}

export interface PlayerHand {
  id: string
  cards: Card[]
  bet: number
  isDoubled: boolean
  isSplit: boolean
  isSplitAces: boolean
  isStood: boolean
  outcome: HandOutcome
  payout: number
}

export type GamePhase =
  | 'betting'
  | 'insurance'
  | 'player-turn'
  | 'dealer-turn'
  | 'round-over'

export type TableTheme = 'emerald' | 'burgundy' | 'midnight' | 'obsidian'

export type LoungeId = 'lounge' | 'monte-carlo' | 'high-roller' | 'vip-privet'

export type BadgeId =
  | 'first-blackjack'
  | 'hot-streak-3'
  | 'hot-streak-5'
  | 'side-bet-hit'
  | 'side-bet-big'
  | 'strategy-master-10'
  | 'high-roller-unlock'
  | 'vip-privet-unlock'

export type SideBetType = 'perfectPairs' | 'twentyOnePlusThree'

export interface SideBetWagers {
  perfectPairs: number
  twentyOnePlusThree: number
}

export type SideBetOutcomeKind =
  | 'perfect-pair'
  | 'colored-pair'
  | 'mixed-pair'
  | 'suited-trips'
  | 'straight-flush'
  | 'three-of-a-kind'
  | 'straight'
  | 'flush'
  | 'none'

export interface SideBetSettlement {
  type: SideBetType
  bet: number
  kind: SideBetOutcomeKind
  multiplier: number
  payout: number
  won: boolean
}

export type AiSeatPosition = 'left' | 'right'

export type AiPlayStyle = 'conservative' | 'balanced' | 'aggressive'

export interface AiProfile {
  id: string
  name: string
  initials: string
  accent: string
  style: AiPlayStyle
  betFactor: number
}

export interface AiSeatState {
  seat: AiSeatPosition
  profile: AiProfile
  bet: number
  cards: Card[]
  isDoubled: boolean
  isActive: boolean
  outcome: HandOutcome
  lastActionKey: TranslationKey | null
}

export interface GameSettings {
  locale: Locale
  loungeId: LoungeId
  deckCount: 1 | 4 | 6 | 8
  dealerHitsSoft17: boolean
  startingBankroll: number
  theme: TableTheme
  soundEnabled: boolean
  ambienceEnabled: boolean
  aiTablematesEnabled: boolean
  animationSpeed: 'normal' | 'fast'
  coachEnabled: boolean
  cardCountingEnabled: boolean
  showMoveHints: boolean
  hideCountValues: boolean
  multiplayerNickname: string
  multiplayerServerUrl: string
}

export interface RoundHistoryItem {
  id: string
  timestamp: number
  totalBet: number
  totalPayout: number
  net: number
  outcomes: HandOutcome[]
  dealerTotal: number
  bankrollAfter?: number
  loungeId?: LoungeId
}

export interface LoungeStatsSummary {
  hands: number
  wins: number
  net: number
}

export interface StrategyMistakeCounts {
  hard: number
  soft: number
  pair: number
  insurance: number
}

export interface StrategyStats {
  decisions: number
  correct: number
  currentStreak: number
  bestStreak: number
  mistakesByCategory: StrategyMistakeCounts
}

export interface GameStats {
  roundsPlayed: number
  handsPlayed: number
  wins: number
  losses: number
  pushes: number
  blackjacks: number
  biggestWin: number
  totalWagered: number
  netProfit: number
  currentStreak: number
  bestStreak: number
  peakBankroll: number
  unlockedLounges: LoungeId[]
  unlockedBadges: BadgeId[]
  sideBetWins: number
  biggestSideBetWin: number
  biggestSideBetMultiplier: number
  byLounge?: Partial<Record<LoungeId, LoungeStatsSummary>>
  history: RoundHistoryItem[]
  strategy: StrategyStats
}

export interface PersistedState {
  bankroll: number
  settings: GameSettings
  stats: GameStats
}

export interface RoundState {
  phase: GamePhase
  shoe: Card[]
  shoeSize: number
  reshuffledThisRound: boolean
  bankroll: number
  stagedBet: number
  lastBet: number
  stagedSideBets: SideBetWagers
  lastSideBets: SideBetWagers
  sideBetResults: SideBetSettlement[]
  dealerCards: Card[]
  playerHands: PlayerHand[]
  activeHandIndex: number
  insuranceBet: number
  insuranceOutcome: 'none' | 'won' | 'lost'
  message: string
  messageKey?: TranslationKey
  messageParams?: Record<string, string | number>
}

export const DEFAULT_SETTINGS: GameSettings = {
  locale: 'tr',
  loungeId: 'lounge',
  deckCount: 6,
  dealerHitsSoft17: true,
  startingBankroll: 1000,
  theme: 'emerald',
  soundEnabled: true,
  ambienceEnabled: true,
  aiTablematesEnabled: true,
  animationSpeed: 'normal',
  coachEnabled: true,
  cardCountingEnabled: true,
  showMoveHints: true,
  hideCountValues: false,
  multiplayerNickname: '',
  multiplayerServerUrl: 'ws://localhost:3121'
}

export const DEFAULT_STRATEGY_STATS: StrategyStats = {
  decisions: 0,
  correct: 0,
  currentStreak: 0,
  bestStreak: 0,
  mistakesByCategory: {
    hard: 0,
    soft: 0,
    pair: 0,
    insurance: 0
  }
}

export const DEFAULT_STATS: GameStats = {
  roundsPlayed: 0,
  handsPlayed: 0,
  wins: 0,
  losses: 0,
  pushes: 0,
  blackjacks: 0,
  biggestWin: 0,
  totalWagered: 0,
  netProfit: 0,
  currentStreak: 0,
  bestStreak: 0,
  peakBankroll: DEFAULT_SETTINGS.startingBankroll,
  unlockedLounges: ['lounge'],
  unlockedBadges: [],
  sideBetWins: 0,
  biggestSideBetWin: 0,
  biggestSideBetMultiplier: 0,
  byLounge: {},
  history: [],
  strategy: {
    ...DEFAULT_STRATEGY_STATS,
    mistakesByCategory: { ...DEFAULT_STRATEGY_STATS.mistakesByCategory }
  }
}

export function createDefaultPersistedState(): PersistedState {
  return {
    bankroll: DEFAULT_SETTINGS.startingBankroll,
    settings: { ...DEFAULT_SETTINGS },
    stats: {
      ...DEFAULT_STATS,
      unlockedLounges: [...DEFAULT_STATS.unlockedLounges],
      unlockedBadges: [...DEFAULT_STATS.unlockedBadges],
      byLounge: {},
      history: [],
      strategy: {
        ...DEFAULT_STRATEGY_STATS,
        mistakesByCategory: { ...DEFAULT_STRATEGY_STATS.mistakesByCategory }
      }
    }
  }
}

export interface UpdateCheckResult {
  status: 'update-available' | 'up-to-date' | 'error'
  currentVersion: string
  latestVersion: string | null
  releaseUrl: string | null
  releaseName: string | null
  publishedAt: string | null
}

export type UpdateMode = 'auto' | 'manual'

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'update-available'
  | 'downloading'
  | 'downloaded'
  | 'up-to-date'
  | 'error'

export interface UpdateState {
  mode: UpdateMode
  status: UpdateStatus
  currentVersion: string
  latestVersion: string | null
  releaseUrl: string | null
  releaseName: string | null
  publishedAt: string | null
  downloadPercent: number | null
  errorMessage: string | null
}

export interface BlackjackAPI {
  loadState: () => Promise<PersistedState>
  saveState: (state: PersistedState) => Promise<void>
  resetState: () => Promise<PersistedState>
  getPlatform: () => string
  getAppVersion: () => Promise<string>
  checkForUpdates: () => Promise<UpdateState>
  getUpdateState: () => Promise<UpdateState>
  downloadUpdate: () => Promise<UpdateState>
  installUpdate: () => Promise<boolean>
  onUpdateStateChange: (listener: (state: UpdateState) => void) => () => void
  openExternalUrl: (url: string) => Promise<boolean>
}
