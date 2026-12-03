import { isNewerVersion, parseSemver } from '@shared/semver'
import type { UpdateCheckResult } from '@shared/types'

export const GITHUB_OWNER = 'ufukkaramalli'
export const GITHUB_REPO = 'eBlackjack'
export const LATEST_RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`
export const DEFAULT_RELEASES_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`

const REQUEST_TIMEOUT_MS = 5000

interface GitHubLatestReleasePayload {
  tag_name?: unknown
  name?: unknown
  html_url?: unknown
  published_at?: unknown
  draft?: unknown
  prerelease?: unknown
}

export function isAllowedReleaseUrl(rawUrl: string): boolean {
  if (typeof rawUrl !== 'string' || rawUrl.trim() === '') return false
  try {
    const parsed = new URL(rawUrl)
    const repoPath = `/${GITHUB_OWNER}/${GITHUB_REPO}`
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'github.com' &&
      (parsed.pathname === repoPath || parsed.pathname.startsWith(`${repoPath}/`))
    )
  } catch {
    return false
  }
}

export async function checkForGitHubUpdate(
  currentVersion: string,
  fetchImpl: typeof fetch = fetch
): Promise<UpdateCheckResult> {
  const errorResult: UpdateCheckResult = {
    status: 'error',
    currentVersion,
    latestVersion: null,
    releaseUrl: DEFAULT_RELEASES_URL,
    releaseName: null,
    publishedAt: null
  }

  try {
    const response = await fetchImpl(LATEST_RELEASE_API_URL, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': `eBlackjack/${currentVersion}`
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    })

    if (!response.ok) {
      return errorResult
    }

    const payload = (await response.json()) as GitHubLatestReleasePayload
    const tagName = typeof payload.tag_name === 'string' ? payload.tag_name.trim() : ''
    const isDraft = payload.draft === true
    const isPrerelease = payload.prerelease === true

    if (!tagName || isDraft || isPrerelease) {
      return {
        status: 'up-to-date',
        currentVersion,
        latestVersion: currentVersion,
        releaseUrl: DEFAULT_RELEASES_URL,
        releaseName: null,
        publishedAt: null
      }
    }

    const parsedLatest = parseSemver(tagName)
    if (!parsedLatest) {
      return errorResult
    }

    const normalizedLatest = `${parsedLatest.major}.${parsedLatest.minor}.${parsedLatest.patch}`
    const candidateUrl = typeof payload.html_url === 'string' ? payload.html_url : ''
    const safeUrl = isAllowedReleaseUrl(candidateUrl) ? candidateUrl : DEFAULT_RELEASES_URL
    const releaseName =
      typeof payload.name === 'string' && payload.name.trim() !== ''
        ? payload.name.trim()
        : `v${normalizedLatest}`
    const publishedAt =
      typeof payload.published_at === 'string' && payload.published_at.trim() !== ''
        ? payload.published_at.trim()
        : null

    if (isNewerVersion(tagName, currentVersion)) {
      return {
        status: 'update-available',
        currentVersion,
        latestVersion: normalizedLatest,
        releaseUrl: safeUrl,
        releaseName,
        publishedAt
      }
    }

    return {
      status: 'up-to-date',
      currentVersion,
      latestVersion: normalizedLatest,
      releaseUrl: safeUrl,
      releaseName,
      publishedAt
    }
  } catch {
    return errorResult
  }
}
