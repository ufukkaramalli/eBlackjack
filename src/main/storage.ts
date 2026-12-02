import { app } from 'electron'
import { promises as fs } from 'fs'
import { join } from 'path'
import {
  createDefaultPersistedState,
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  type PersistedState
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

  const stats = {
    ...DEFAULT_STATS,
    ...(data.stats && typeof data.stats === 'object' ? data.stats : {}),
    history: Array.isArray(data.stats?.history) ? data.stats.history.slice(0, 30) : []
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
