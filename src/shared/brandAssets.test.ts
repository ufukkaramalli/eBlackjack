import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

interface DecodedPng {
  width: number
  height: number
  colorType: number
  rgba: Buffer
}

function decodePng(buf: Buffer): DecodedPng {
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

  expect(colorType).toBe(6) // 8-bit RGBA
  const raw = inflateSync(Buffer.concat(idats))
  const bpp = 4
  const stride = width * bpp
  const rgba = Buffer.alloc(height * stride)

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
      const a = x >= bpp ? rgba[y * stride + x - bpp] : 0
      const b = y > 0 ? rgba[(y - 1) * stride + x] : 0
      const c = x >= bpp && y > 0 ? rgba[(y - 1) * stride + x - bpp] : 0
      let val = xVal
      if (filter === 1) val = (xVal + a) & 255
      else if (filter === 2) val = (xVal + b) & 255
      else if (filter === 3) val = (xVal + ((a + b) >> 1)) & 255
      else if (filter === 4) val = (xVal + paeth(a, b, c)) & 255
      rgba[y * stride + x] = val
    }
  }

  return { width, height, colorType, rgba }
}

function pixelLuminance(img: DecodedPng, x: number, y: number): number {
  const i = (y * img.width + x) * 4
  const a = img.rgba[i + 3] / 255
  return (0.2126 * img.rgba[i] + 0.7152 * img.rgba[i + 1] + 0.0722 * img.rgba[i + 2]) * a
}

function pixelAlpha(img: DecodedPng, x: number, y: number): number {
  return img.rgba[(y * img.width + x) * 4 + 3]
}

function readIcoLayers(icoPath: string): DecodedPng[] {
  const ico = readFileSync(icoPath)
  expect(ico.readUInt16LE(0)).toBe(0)
  expect(ico.readUInt16LE(2)).toBe(1)
  const count = ico.readUInt16LE(4)
  const layers: DecodedPng[] = []

  for (let i = 0; i < count; i++) {
    const base = 6 + i * 16
    const w = ico.readUInt8(base) || 256
    const h = ico.readUInt8(base + 1) || 256
    const size = ico.readUInt32LE(base + 8)
    const offset = ico.readUInt32LE(base + 12)
    const decoded = decodePng(ico.subarray(offset, offset + size))
    expect(decoded.width).toBe(w)
    expect(decoded.height).toBe(h)
    layers.push(decoded)
  }

  return layers
}

const ROOT = resolve(__dirname, '../..')

describe('eBlackjack e21 brand assets', () => {
  it('preserves full unclipped squircle and chrome monogram across all 7 Windows ICO layers', () => {
    const layers = readIcoLayers(resolve(ROOT, 'build/icon.ico'))
    expect(layers.map((l) => l.width)).toEqual([16, 24, 32, 48, 64, 128, 256])

    for (const layer of layers) {
      let minY = layer.height
      let maxY = -1
      let brightPixels = 0

      for (let y = 0; y < layer.height; y++) {
        for (let x = 0; x < layer.width; x++) {
          if (pixelAlpha(layer, x, y) > 20) {
            if (y < minY) minY = y
            if (y > maxY) maxY = y
          }
          if (pixelLuminance(layer, x, y) >= 135) {
            brightPixels++
          }
        }
      }

      const verticalCoverage = (maxY - minY + 1) / layer.height
      const brightRatio = brightPixels / (layer.width * layer.height)

      expect(verticalCoverage, `layer ${layer.width}px vertical coverage`).toBeGreaterThan(0.8)
      expect(brightRatio, `layer ${layer.width}px chrome monogram pixel ratio`).toBeGreaterThan(0.08)
    }
  })

  it('keeps 16x16 ICO monogram legible with >=6px glyph height and clean dark glyph separation', () => {
    const layers = readIcoLayers(resolve(ROOT, 'build/icon.ico'))
    const icon16 = layers.find((l) => l.width === 16)
    expect(icon16).toBeDefined()
    if (!icon16) return

    let minBrightY = 16
    let maxBrightY = -1
    const colHasBright: boolean[] = Array(16).fill(false)

    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (pixelLuminance(icon16, x, y) >= 135) {
          if (y < minBrightY) minBrightY = y
          if (y > maxBrightY) maxBrightY = y
          colHasBright[x] = true
        }
      }
    }

    const glyphHeight = maxBrightY - minBrightY + 1
    expect(glyphHeight, '16x16 glyph vertical span in pixels').toBeGreaterThanOrEqual(6)

    // Count distinct bright horizontal glyph groups separated by at least 1 dark column
    let glyphGroups = 0
    for (let x = 0; x < 16; x++) {
      if (colHasBright[x] && (x === 0 || !colHasBright[x - 1])) {
        glyphGroups++
      }
    }
    expect(glyphGroups, 'distinct separated glyphs (e, 2, 1) at 16x16').toBe(3)
  })

  it('keeps logo-mark.png transparent at all corners with opaque chrome pixels in center', () => {
    const mark = decodePng(readFileSync(resolve(ROOT, 'src/renderer/src/assets/logo-mark.png')))
    expect(mark.width).toBe(512)
    expect(mark.height).toBe(512)
    expect([
      pixelAlpha(mark, 0, 0),
      pixelAlpha(mark, 511, 0),
      pixelAlpha(mark, 0, 511),
      pixelAlpha(mark, 511, 511)
    ]).toEqual([0, 0, 0, 0])
    expect(pixelAlpha(mark, 256, 256)).toBe(255)
  })
})
