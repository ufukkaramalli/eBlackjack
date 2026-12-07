import { app } from 'electron'
import { promises as fs } from 'fs'
import { join } from 'path'
import { isLocale } from '@shared/i18n'
import { BADGE_DEFINITIONS } from '@shared/engine/challenges'
import { computeUnlockedLounges, isLoungeId } from '@shared/engine/lounges'
import { isValidWsUrl, sanitizeNickname } from '../shared/multiplayer/protocol'
import {
  createDefaultPersistedState,
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  DEFAULT_STRATEGY_STATS,
  type BadgeId,
  type GameStats,
  type LoungeId,
  type LoungeStatsSummary,
  type PersistedState,
  type StrategyMistakeCounts,
  type StrategyStats
} from '@shared/types'

const STATE_FILE = 'blackjack-state.json'

function getStatePath(): string {
  return join(app.getPath('userData'), STATE_FILE)
}

export function sanitizeState(raw: unknown): PersistedState {
  const defaults = createDefaultPersistedState()
  if (!raw || typeof raw !== 'object') return defaults

  const data = raw as Partial<PersistedState>
  const settings = {
    ...DEFAULT_SETTINGS,
    ...(data.settings && typeof data.settings === 'object' ? data.settings : {})
  }

  const validDecks = [1, 4, 6, 8] as const
  if (!validDecks.includes(settings.deckCount)) {
    settings.deckCount = DEFAULT_SETTINGS.deckCount
  }

  const validThemes = ['emerald', 'burgundy', 'midnight', 'obsidian'] as const
  if (!validThemes.includes(settings.theme)) {
    settings.theme = DEFAULT_SETTINGS.theme
  }

  if (!isLocale(settings.locale)) {
    settings.locale = DEFAULT_SETTINGS.locale
  }

  if (!isLoungeId(settings.loungeId)) {
    settings.loungeId = DEFAULT_SETTINGS.loungeId
  }

  if (typeof settings.ambienceEnabled !== 'boolean') {
    settings.ambienceEnabled = DEFAULT_SETTINGS.ambienceEnabled
  }
  if (typeof settings.aiTablematesEnabled !== 'boolean') {
    settings.aiTablematesEnabled = DEFAULT_SETTINGS.aiTablematesEnabled
  }

  if (typeof settings.coachEnabled !== 'boolean') {
    settings.coachEnabled = DEFAULT_SETTINGS.coachEnabled
  }
  if (typeof settings.cardCountingEnabled !== 'boolean') {
    settings.cardCountingEnabled = DEFAULT_SETTINGS.cardCountingEnabled
  }
  if (typeof settings.showMoveHints !== 'boolean') {
    settings.showMoveHints = DEFAULT_SETTINGS.showMoveHints
  }
  if (typeof settings.hideCountValues !== 'boolean') {
    settings.hideCountValues = DEFAULT_SETTINGS.hideCountValues
  }

  settings.multiplayerNickname =
    typeof settings.multiplayerNickname === 'string'
      ? (sanitizeNickname(settings.multiplayerNickname) ?? '')
      : DEFAULT_SETTINGS.multiplayerNickname

  settings.multiplayerServerUrl =
    typeof settings.multiplayerServerUrl === 'string' && isValidWsUrl(settings.multiplayerServerUrl)
      ? settings.multiplayerServerUrl.trim()
      : DEFAULT_SETTINGS.multiplayerServerUrl

  const rawStats: Partial<GameStats> =
    data.stats && typeof data.stats === 'object' ? data.stats : {}
  const rawStrategy: Partial<StrategyStats> =
    rawStats.strategy && typeof rawStats.strategy === 'object' ? rawStats.strategy : {}
  const rawMistakes: Partial<StrategyMistakeCounts> =
    rawStrategy.mistakesByCategory && typeof rawStrategy.mistakesByCategory === 'object'
      ? rawStrategy.mistakesByCategory
      : {}

  const nonNegInt = (val: unknown, fallback: number): number =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.floor(val) : fallback

  const validBadgeIds = new Set<string>(BADGE_DEFINITIONS.map((b) => b.id))

  const byLounge: Partial<Record<LoungeId, LoungeStatsSummary>> = {}
  if (rawStats.byLounge && typeof rawStats.byLounge === 'object') {
    for (const [key, val] of Object.entries(rawStats.byLounge)) {
      if (!isLoungeId(key) || !val || typeof val !== 'object') continue
      const entry = val as Partial<LoungeStatsSummary>
      const hands = nonNegInt(entry.hands, 0)
      const wins = Math.min(hands, nonNegInt(entry.wins, 0))
      const net = typeof entry.net === 'number' && Number.isFinite(entry.net) ? Math.trunc(entry.net) : 0
      byLounge[key] = { hands, wins, net }
    }
  }

  const sanitizedHistory = Array.isArray(rawStats.history)
    ? rawStats.history
        .slice(0, 30)
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({
          ...item,
          ...(isLoungeId(item.loungeId) ? { loungeId: item.loungeId } : { loungeId: undefined })
        }))
    : []

  const baseStats: GameStats = {
    ...DEFAULT_STATS,
    ...rawStats,
    peakBankroll: nonNegInt(rawStats.peakBankroll, DEFAULT_STATS.peakBankroll),
    unlockedLounges: Array.isArray(rawStats.unlockedLounges)
      ? rawStats.unlockedLounges.filter(isLoungeId)
      : [...DEFAULT_STATS.unlockedLounges],
    unlockedBadges: Array.isArray(rawStats.unlockedBadges)
      ? rawStats.unlockedBadges.filter((id): id is BadgeId => typeof id === 'string' && validBadgeIds.has(id))
      : [...DEFAULT_STATS.unlockedBadges],
    sideBetWins: nonNegInt(rawStats.sideBetWins, 0),
    biggestSideBetWin: nonNegInt(rawStats.biggestSideBetWin, 0),
    biggestSideBetMultiplier: nonNegInt(rawStats.biggestSideBetMultiplier, 0),
    byLounge,
    history: sanitizedHistory,
    strategy: {
      decisions: nonNegInt(rawStrategy.decisions, DEFAULT_STRATEGY_STATS.decisions),
      correct: nonNegInt(rawStrategy.correct, DEFAULT_STRATEGY_STATS.correct),
      currentStreak: nonNegInt(rawStrategy.currentStreak, DEFAULT_STRATEGY_STATS.currentStreak),
      bestStreak: nonNegInt(rawStrategy.bestStreak, DEFAULT_STRATEGY_STATS.bestStreak),
      mistakesByCategory: {
        hard: nonNegInt(rawMistakes.hard, DEFAULT_STRATEGY_STATS.mistakesByCategory.hard),
        soft: nonNegInt(rawMistakes.soft, DEFAULT_STRATEGY_STATS.mistakesByCategory.soft),
        pair: nonNegInt(rawMistakes.pair, DEFAULT_STRATEGY_STATS.mistakesByCategory.pair),
        insurance: nonNegInt(
          rawMistakes.insurance,
          DEFAULT_STRATEGY_STATS.mistakesByCategory.insurance
        )
      }
    }
  }

  const bankroll =
    typeof data.bankroll === 'number' && Number.isFinite(data.bankroll) && data.bankroll >= 0
      ? Math.floor(data.bankroll)
      : defaults.bankroll

  const stats: GameStats = {
    ...baseStats,
    peakBankroll: Math.max(baseStats.peakBankroll, bankroll),
    unlockedLounges: computeUnlockedLounges(bankroll, baseStats)
  }

  return { bankroll, settings, stats }
}

export async function loadPersistedState(): Promise<PersistedState> {
  const filePath = getStatePath()
  try {
    const content = await fs.readFile(filePath, 'utf-8')
    return sanitizeState(JSON.parse(content))
  } catch {
    return createDefaultPersistedState()
  }
}

export async function savePersistedState(state: PersistedState): Promise<void> {
  const filePath = getStatePath()
  const tmpPath = `${filePath}.tmp`
  const clean = sanitizeState(state)
  await fs.mkdir(app.getPath('userData'), { recursive: true })
  await fs.writeFile(tmpPath, JSON.stringify(clean, null, 2), 'utf-8')
  await fs.rename(tmpPath, filePath)
}

export async function resetPersistedState(): Promise<PersistedState> {
  const fresh = createDefaultPersistedState()
  await savePersistedState(fresh)
  return fresh
}
