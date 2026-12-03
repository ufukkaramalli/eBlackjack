import { describe, expect, it } from 'vitest'
import { isNewerVersion, parseSemver } from './semver'

describe('SemVer parsing and comparison', () => {
  it('parses standard and v-prefixed versions including prerelease tags', () => {
    expect(parseSemver('1.0.1')).toEqual({ major: 1, minor: 0, patch: 1, prerelease: null })
    expect(parseSemver('v2.14.3')).toEqual({ major: 2, minor: 14, patch: 3, prerelease: null })
    expect(parseSemver('v1.2.0-beta.1')).toEqual({
      major: 1,
      minor: 2,
      patch: 0,
      prerelease: 'beta.1'
    })
    expect(parseSemver('1.2.0+build.42')).toEqual({
      major: 1,
      minor: 2,
      patch: 0,
      prerelease: null
    })
    expect(parseSemver('not-a-version')).toBeNull()
    expect(parseSemver('')).toBeNull()
  })

  it('detects newer major, minor, and patch versions', () => {
    expect(isNewerVersion('2.0.0', '1.9.9')).toBe(true)
    expect(isNewerVersion('v1.2.0', '1.1.9')).toBe(true)
    expect(isNewerVersion('v1.0.2', '1.0.1')).toBe(true)
  })

  it('returns false for equal, older, or invalid versions', () => {
    expect(isNewerVersion('1.0.1', '1.0.1')).toBe(false)
    expect(isNewerVersion('v1.0.1', '1.0.1')).toBe(false)
    expect(isNewerVersion('1.0.0', '1.0.1')).toBe(false)
    expect(isNewerVersion('0.9.9', '1.0.0')).toBe(false)
    expect(isNewerVersion('invalid', '1.0.1')).toBe(false)
    expect(isNewerVersion('1.2.0', 'invalid')).toBe(false)
  })

  it('never recommends prerelease builds over stable builds of same or lower version', () => {
    expect(isNewerVersion('1.2.0-beta.1', '1.2.0')).toBe(false)
    expect(isNewerVersion('1.3.0-rc.1', '1.2.0')).toBe(false)
    expect(isNewerVersion('1.2.0', '1.2.0-beta.1')).toBe(true)
  })
})
