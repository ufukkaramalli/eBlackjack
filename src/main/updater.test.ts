import { describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_RELEASES_URL,
  checkForGitHubUpdate,
  isAllowedReleaseUrl
} from './updater'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  })
}

describe('GitHub Releases updater', () => {
  it('validates allowed GitHub repository release URLs strictly', () => {
    expect(isAllowedReleaseUrl('https://github.com/ufukkaramalli/eBlackjack/releases')).toBe(true)
    expect(
      isAllowedReleaseUrl('https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.2.0')
    ).toBe(true)
    expect(isAllowedReleaseUrl('http://github.com/ufukkaramalli/eBlackjack/releases')).toBe(false)
    expect(isAllowedReleaseUrl('https://github.com/other/repo/releases')).toBe(false)
    expect(isAllowedReleaseUrl('https://evil.example.com/eBlackjack')).toBe(false)
    expect(isAllowedReleaseUrl('javascript:alert(1)')).toBe(false)
    expect(isAllowedReleaseUrl('')).toBe(false)
  })

  it('reports update-available when latest GitHub release is newer than current version', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        tag_name: 'v1.2.0',
        name: 'v1.2.0',
        html_url: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.2.0',
        published_at: '2026-12-03T12:00:00Z',
        draft: false,
        prerelease: false
      })
    )

    const result = await checkForGitHubUpdate('1.0.1', fetchMock)

    expect(result).toEqual({
      status: 'update-available',
      currentVersion: '1.0.1',
      latestVersion: '1.2.0',
      releaseUrl: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.2.0',
      releaseName: 'v1.2.0',
      publishedAt: '2026-12-03T12:00:00Z'
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reports up-to-date when installed version matches or exceeds latest release', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        tag_name: 'v1.0.1',
        name: 'v1.0.1',
        html_url: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v1.0.1',
        published_at: '2026-12-03T12:00:00Z',
        draft: false,
        prerelease: false
      })
    )

    const result = await checkForGitHubUpdate('1.0.1', fetchMock)
    expect(result.status).toBe('up-to-date')
    expect(result.latestVersion).toBe('1.0.1')
  })

  it('ignores draft and prerelease responses and treats them as up-to-date', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        tag_name: 'v2.0.0-beta.1',
        name: 'Beta',
        html_url: 'https://github.com/ufukkaramalli/eBlackjack/releases/tag/v2.0.0-beta.1',
        draft: false,
        prerelease: true
      })
    )

    const result = await checkForGitHubUpdate('1.0.1', fetchMock)
    expect(result.status).toBe('up-to-date')
  })

  it('falls back to safe repository releases URL when API returns untrusted html_url', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        tag_name: 'v1.3.0',
        name: 'v1.3.0',
        html_url: 'https://malicious.example.com/phish',
        draft: false,
        prerelease: false
      })
    )

    const result = await checkForGitHubUpdate('1.0.1', fetchMock)
    expect(result.status).toBe('update-available')
    expect(result.releaseUrl).toBe(DEFAULT_RELEASES_URL)
  })

  it('returns status error without throwing on HTTP error or network/timeout failure', async () => {
    const httpErrorFetch = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ message: 'rate limit' }, 403))
    const errRes1 = await checkForGitHubUpdate('1.0.1', httpErrorFetch)
    expect(errRes1.status).toBe('error')
    expect(errRes1.latestVersion).toBeNull()

    const offlineFetch = vi.fn<typeof fetch>().mockRejectedValue(new Error('ECONNREFUSED'))
    const errRes2 = await checkForGitHubUpdate('1.0.1', offlineFetch)
    expect(errRes2.status).toBe('error')
    expect(errRes2.currentVersion).toBe('1.0.1')
  })
})
