import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../..')

const COURT_FILES = [
  'court-j-dark.png',
  'court-j-red.png',
  'court-q-dark.png',
  'court-q-red.png',
  'court-k-dark.png',
  'court-k-red.png'
] as const

function decodePngPixels(filePath: string): {
  width: number
  height: number
  bpp: number
  pixels: Buffer
} {
  const buf = readFileSync(filePath)
  expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')

  let pos = 8
  let width = 0
  let height = 0
  let colorType = 0
  const idats: Buffer[] = []

  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos)
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii')
    const data = buf.subarray(pos + 8, pos + 8 + len)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      colorType = data[9]
    } else if (type === 'IDAT') {
      idats.push(data)
    }
    pos += 12 + len
  }

  expect([2, 6]).toContain(colorType)
  const bpp = colorType === 6 ? 4 : 3
  const stride = width * bpp
  const raw = inflateSync(Buffer.concat(idats))
  const pixels = Buffer.alloc(height * stride)

  const paeth = (a: number, b: number, c: number): number => {
    const p = a + b - c
    const pa = Math.abs(p - a)
    const pb = Math.abs(p - b)
    const pc = Math.abs(p - c)
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
  }

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const rowOff = y * (stride + 1) + 1
    for (let x = 0; x < stride; x++) {
      const xVal = raw[rowOff + x]
      const a = x >= bpp ? pixels[y * stride + x - bpp] : 0
      const b = y > 0 ? pixels[(y - 1) * stride + x] : 0
      const c = x >= bpp && y > 0 ? pixels[(y - 1) * stride + x - bpp] : 0
      let val = xVal
      if (filter === 1) val = (xVal + a) & 255
      else if (filter === 2) val = (xVal + b) & 255
      else if (filter === 3) val = (xVal + ((a + b) >> 1)) & 255
      else if (filter === 4) val = (xVal + paeth(a, b, c)) & 255
      pixels[y * stride + x] = val
    }
  }

  return { width, height, bpp, pixels }
}

function measureRedDominance(filePath: string): number {
  const { width, height, bpp, pixels } = decodePngPixels(filePath)
  let total = 0
  const count = width * height
  for (let i = 0; i < count; i++) {
    const off = i * bpp
    const r = pixels[off]
    const g = pixels[off + 1]
    const b = pixels[off + 2]
    total += Math.max(0, r - (g + b) / 2)
  }
  return total / count
}

describe('Architectural Chrome urban playing card assets', () => {
  it('ships all 6 J/Q/K court PNG assets at exact 400x560 portrait resolution within 350KB each', () => {
    for (const file of COURT_FILES) {
      const fullPath = resolve(ROOT, 'src/renderer/src/assets/cards', file)
      expect(existsSync(fullPath), `${file} exists`).toBe(true)
      const buf = readFileSync(fullPath)
      expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
      expect(buf.readUInt32BE(16), `${file} width`).toBe(400)
      expect(buf.readUInt32BE(20), `${file} height`).toBe(560)
      expect(statSync(fullPath).size, `${file} byte budget`).toBeLessThanOrEqual(350 * 1024)
    }
  })

  it('gives red court cards noticeably warmer crimson saturation than dark obsidian counterparts', () => {
    for (const rank of ['j', 'q', 'k'] as const) {
      const darkRedness = measureRedDominance(
        resolve(ROOT, `src/renderer/src/assets/cards/court-${rank}-dark.png`)
      )
      const redRedness = measureRedDominance(
        resolve(ROOT, `src/renderer/src/assets/cards/court-${rank}-red.png`)
      )
      expect(redRedness, `court-${rank}-red red dominance`).toBeGreaterThan(darkRedness + 8)
    }
  })

  it('removes legacy navy-gold card artifacts and keeps all card surfaces CSP-safe (no external URLs)', () => {
    const filesToCheck = [
      'src/renderer/src/components/PlayingCard.vue',
      'src/renderer/src/components/CardFront.vue',
      'src/renderer/src/components/CardBack.vue',
      'src/renderer/src/components/SuitIcon.vue',
      'src/renderer/src/components/DealerShoe.vue',
      'src/renderer/src/components/HandArea.vue',
      'src/renderer/src/assets/main.css'
    ]

    for (const relPath of filesToCheck) {
      const src = readFileSync(resolve(ROOT, relPath), 'utf8')
      expect(src, `${relPath} has no legacy navy #17243b`).not.toContain('#17243b')
      expect(src, `${relPath} has no legacy navy #16233a`).not.toContain('#16233a')
      expect(src, `${relPath} has no external URLs violating CSP`).not.toMatch(/https?:\/\//i)
    }

    const handArea = readFileSync(resolve(ROOT, 'src/renderer/src/components/HandArea.vue'), 'utf8')
    expect(handArea, 'HandArea empty card slot no longer renders legacy spade glyph').not.toContain('>♠<')
  })

  it('renders full-bleed court illustrations without inner rectangular borders on any card front', () => {
    const cardFront = readFileSync(resolve(ROOT, 'src/renderer/src/components/CardFront.vue'), 'utf8')
    const courtImgBlock = cardFront.match(/<img[\s\S]*?:src="courtArtSrc"[\s\S]*?\/>/)
    expect(courtImgBlock, 'CardFront renders courtArtSrc img').not.toBeNull()
    expect(courtImgBlock?.[0], 'court illustration fills the full card front via object-cover').toContain(
      'object-cover'
    )
    expect(courtImgBlock?.[0], 'court illustration must not shrink inside object-contain').not.toContain(
      'object-contain'
    )
    expect(cardFront, 'court illustration wrapper fills full card (inset-0)').toMatch(
      /v-if="courtArtSrc"[\s\S]*?inset-0/
    )
    expect(cardFront, 'no vertical letterbox padding on court art').not.toContain('py-[8px]')

    for (const forbiddenBorder of [
      'border-[#d11d3b]/40',
      'border-[#5c6674]/45',
      'border-[#b9c2ce]/45',
      'border-[#c4ccd6]/32'
    ]) {
      expect(cardFront, `no inner border class ${forbiddenBorder}`).not.toContain(forbiddenBorder)
    }
  })
})
