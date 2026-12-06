import { app } from 'electron'
import { promises as fs } from 'fs'
import { join } from 'path'
import { isLocale } from '@shared/i18n'
import {
  createDefaultPersistedState,
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  DEFAULT_STRATEGY_STATS,
  type GameStats,
  type PersistedState,
  type StrategyMistakeCounts,
  type StrategyStats
} from '@shared/types'

const STATE_FILE = 'blackjack-state.json'

function getStatePath(): string {
  return join(app.getPath('userData'), STATE_FILE)
}

function sanitizeState(raw: unknown): PersistedState {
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

  const validThemes = ['emerald', 'burgundy', 'midnight'] as const
  if (!validThemes.includes(settings.theme)) {
    settings.theme = DEFAULT_SETTINGS.theme
  }

  if (!isLocale(settings.locale)) {
    settings.locale = DEFAULT_SETTINGS.locale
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

  const stats = {
    ...DEFAULT_STATS,
    ...rawStats,
    history: Array.isArray(rawStats.history) ? rawStats.history.slice(0, 30) : [],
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
