export interface ParsedSemver {
  major: number
  minor: number
  patch: number
  prerelease: string | null
}

const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/

export function parseSemver(input: string): ParsedSemver | null {
  if (typeof input !== 'string') return null
  const match = SEMVER_RE.exec(input.trim())
  if (!match) return null

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ?? null
  }
}

/**
 * Returns true strictly when `latest` is a valid stable (non-prerelease) version
 * newer than `current`.
 */
export function isNewerVersion(latest: string, current: string): boolean {
  const next = parseSemver(latest)
  const curr = parseSemver(current)
  if (!next || !curr) return false

  // Never recommend prerelease versions as stable updates
  if (next.prerelease !== null) return false

  if (next.major !== curr.major) return next.major > curr.major
  if (next.minor !== curr.minor) return next.minor > curr.minor
  if (next.patch !== curr.patch) return next.patch > curr.patch

  // Same major.minor.patch: stable release is newer than a prerelease build
  return curr.prerelease !== null
}
