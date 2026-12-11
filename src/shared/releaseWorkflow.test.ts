import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const yaml = require('js-yaml') as { load: (input: string) => Record<string, unknown> }

const ROOT = resolve(__dirname, '../..')

describe('release CI workflows and electron-builder config', () => {
  it('parses all GitHub workflow files and electron-builder.yml as valid YAML', () => {
    const files = [
      '.github/workflows/ci.yml',
      '.github/workflows/release.yml',
      '.github/workflows/build-release.yml',
      'electron-builder.yml'
    ]

    for (const relPath of files) {
      const content = readFileSync(resolve(ROOT, relPath), 'utf8')
      expect(() => yaml.load(content), `${relPath} must be valid YAML`).not.toThrow()
    }

    const releaseDoc = yaml.load(
      readFileSync(resolve(ROOT, '.github/workflows/release.yml'), 'utf8')
    ) as { jobs?: Record<string, unknown> }
    expect(releaseDoc.jobs).toHaveProperty('release')
    expect(releaseDoc.jobs).toHaveProperty('build-release')
  })

  it('defines reusable unsigned 3-platform build-release.yml workflow', () => {
    const workflowPath = resolve(ROOT, '.github/workflows/build-release.yml')
    expect(existsSync(workflowPath)).toBe(true)

    const content = readFileSync(workflowPath, 'utf8')
    expect(content).toContain('workflow_call:')
    expect(content).toContain('workflow_dispatch:')
    expect(content).toContain('windows-latest')
    expect(content).toContain('macos-latest')
    expect(content).toContain('ubuntu-latest')
    expect(content).toContain("CSC_IDENTITY_AUTO_DISCOVERY: 'false'")
    expect(content).toContain('--publish never')
    expect(content).toContain('npm version')
    expect(content).toContain('--no-git-tag-version')
    expect(content).toContain('gh release upload')
    expect(content).toContain('--clobber')
    // Must not blindly upload raw release/* (which includes unpacked dirs and debug yaml)
    expect(content).not.toMatch(/gh release upload[^\n]*release\/\*/)
  })

  it('wires release.yml outputs into build-release.yml on new releases only', () => {
    const content = readFileSync(resolve(ROOT, '.github/workflows/release.yml'), 'utf8')
    expect(content).toContain('outputs:')
    expect(content).toContain('released:')
    expect(content).toContain('version:')
    expect(content).toContain('uses: ./.github/workflows/build-release.yml')
    expect(content).toContain("needs.release.outputs.released == 'true'")
  })

  it('prevents artifact name collisions across macOS arches and Windows portable in electron-builder.yml', () => {
    const content = readFileSync(resolve(ROOT, 'electron-builder.yml'), 'utf8')
    expect(content).toMatch(/dmg:\s*\n\s*artifactName:\s*\$\{name\}-\$\{version\}-\$\{arch\}\.\$\{ext\}/)
    expect(content).toMatch(/portable:\s*\n\s*artifactName:\s*\$\{name\}-\$\{version\}-portable\.\$\{ext\}/)
  })

  it('avoids direct GitHub expression interpolation inside bash run blocks in build-release.yml', () => {
    const content = readFileSync(resolve(ROOT, '.github/workflows/build-release.yml'), 'utf8')
    const lines = content.split('\n')
    let inRunBlock = false
    let runIndent = 0
    const unsafeLines: string[] = []

    for (const line of lines) {
      const trimmed = line.trim()
      const indent = line.length - line.trimStart().length
      if (/^run:\s*\|/.test(trimmed)) {
        inRunBlock = true
        runIndent = indent
        continue
      }
      if (/^run:\s*\S/.test(trimmed)) {
        if (/\$\{\{\s*(inputs|steps)\./.test(trimmed)) {
          unsafeLines.push(trimmed)
        }
        inRunBlock = false
        continue
      }
      if (inRunBlock) {
        if (trimmed !== '' && indent <= runIndent) {
          inRunBlock = false
        } else if (/\$\{\{\s*(inputs|steps)\./.test(line)) {
          unsafeLines.push(trimmed)
        }
      }
    }

    expect(unsafeLines).toEqual([])
  })

  it('keeps SettingsModal scrollable at minimum Electron window height', () => {
    const content = readFileSync(
      resolve(ROOT, 'src/renderer/src/components/SettingsModal.vue'),
      'utf8'
    )
    expect(content).toMatch(
      /class="[^"]*modal-panel[^"]*max-h-\[calc\(100vh-2rem\)\][^"]*overflow-y-auto/
    )
  })

  it('configures GitHub publish metadata and electron-updater dependency for in-app updates', () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>
    }
    expect(pkg.dependencies).toHaveProperty('electron-updater')

    const builderDoc = yaml.load(
      readFileSync(resolve(ROOT, 'electron-builder.yml'), 'utf8')
    ) as { publish?: Array<Record<string, unknown>> | Record<string, unknown> }
    const publishEntries = Array.isArray(builderDoc.publish)
      ? builderDoc.publish
      : builderDoc.publish
        ? [builderDoc.publish]
        : []
    expect(publishEntries).toContainEqual(
      expect.objectContaining({
        provider: 'github',
        owner: 'ufukkaramalli',
        repo: 'eBlackjack'
      })
    )
  })

  it('uploads electron-updater metadata files (latest.yml, latest-linux.yml, blockmap) in build-release.yml', () => {
    const content = readFileSync(
      resolve(ROOT, '.github/workflows/build-release.yml'),
      'utf8'
    )
    expect(content).toContain('release/latest.yml')
    expect(content).toContain('release/latest-linux.yml')
    expect(content).toContain('release/*.blockmap')
  })

  it('only passes existing metadata files to gh release upload for Windows, Linux, and macOS', () => {
    const doc = yaml.load(
      readFileSync(resolve(ROOT, '.github/workflows/build-release.yml'), 'utf8')
    ) as {
      jobs?: { build?: { steps?: Array<{ name?: string; run?: string }> } }
    }
    const uploadStep = doc.jobs?.build?.steps?.find(
      (s) => s.name === 'Upload installers to GitHub Release'
    )
    expect(uploadStep?.run).toBeTruthy()

    const script = `gh() {\n  for arg in "$@"; do\n    printf 'GH_ARG:%s\\n' "$arg"\n  done\n}\n${uploadStep!.run}`

    const scenarios: Array<{
      name: string
      present: string[]
      absent: string[]
    }> = [
      {
        name: 'windows',
        present: [
          'release/eblackjack-1.3.0-setup.exe',
          'release/eblackjack-1.3.0-setup.exe.blockmap',
          'release/eblackjack-1.3.0-portable.exe',
          'release/latest.yml'
        ],
        absent: ['release/latest-linux.yml']
      },
      {
        name: 'linux',
        present: [
          'release/eblackjack-1.3.0.AppImage',
          'release/eblackjack_1.3.0_amd64.deb',
          'release/latest-linux.yml'
        ],
        absent: ['release/latest.yml']
      },
      {
        name: 'macos',
        present: [
          'release/eblackjack-1.3.0-arm64.dmg',
          'release/eBlackjack-1.3.0-arm64-mac.zip'
        ],
        absent: ['release/latest.yml', 'release/latest-linux.yml']
      }
    ]

    for (const scenario of scenarios) {
      const workDir = mkdtempSync(resolve(tmpdir(), `ebj-upload-${scenario.name}-`))
      try {
        mkdirSync(resolve(workDir, 'release'), { recursive: true })
        for (const relFile of scenario.present) {
          writeFileSync(resolve(workDir, relFile), 'stub')
        }

        const stdout = execFileSync('bash', ['-euo', 'pipefail', '-c', script], {
          cwd: workDir,
          env: { ...process.env, RELEASE_TAG: 'v1.3.0' },
          encoding: 'utf8'
        })
        const uploadedArgs = stdout
          .split(/\r?\n/)
          .filter((line) => line.startsWith('GH_ARG:release/'))
          .map((line) => line.slice('GH_ARG:'.length))

        for (const expectedFile of scenario.present) {
          expect(uploadedArgs, `${scenario.name} should upload ${expectedFile}`).toContain(
            expectedFile
          )
        }
        for (const missingFile of scenario.absent) {
          expect(uploadedArgs, `${scenario.name} must not pass missing ${missingFile}`).not.toContain(
            missingFile
          )
        }
      } finally {
        rmSync(workDir, { recursive: true, force: true })
      }
    }
  })

  it('configures explicit macOS ad-hoc signing in electron-builder.yml', () => {
    const builderDoc = yaml.load(
      readFileSync(resolve(ROOT, 'electron-builder.yml'), 'utf8')
    ) as {
      mac?: {
        identity?: string | null
        hardenedRuntime?: boolean
        notarize?: boolean
      }
    }

    expect(builderDoc.mac).toBeDefined()
    expect(builderDoc.mac?.identity).toBe('-')
    expect(builderDoc.mac?.hardenedRuntime).toBe(false)
    expect(builderDoc.mac?.notarize).toBe(false)
  })

  it('verifies macOS ad-hoc code signatures in build-release.yml before uploading', () => {
    const doc = yaml.load(
      readFileSync(resolve(ROOT, '.github/workflows/build-release.yml'), 'utf8')
    ) as {
      jobs?: {
        build?: {
          steps?: Array<{ name?: string; if?: string; run?: string }>
        }
      }
    }

    const steps = doc.jobs?.build?.steps ?? []
    const verifyIndex = steps.findIndex(
      (s) => s.name === 'Verify macOS ad-hoc code signatures'
    )
    const uploadIndex = steps.findIndex(
      (s) => s.name === 'Upload installers to GitHub Release'
    )

    expect(verifyIndex).toBeGreaterThan(-1)
    expect(uploadIndex).toBeGreaterThan(verifyIndex)

    const verifyStep = steps[verifyIndex]
    expect(verifyStep.if).toBe("matrix.platform == 'mac'")
    expect(verifyStep.run).toContain('codesign --verify --deep --strict')
    expect(verifyStep.run).toContain('release/mac*/eBlackjack.app')
    expect(verifyStep.run).toContain('Signature=adhoc')
    expect(verifyStep.run).toContain('Signature=unsigned')
  })
})
