// Generates the Sorte no Play clover as SVG and PNG from the same artwork.
// Run: node scripts/generateIcons.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const TILE_TOP = [16, 34, 28]
const TILE_BOTTOM = [7, 18, 15]
const CLOVER_TOP = [113, 247, 164]
const CLOVER_BOTTOM = [31, 205, 115]
const RIM = [48, 115, 81]
const SUPERSAMPLE = 4

const CENTER_X = 16
const CENTER_Y = 14.6
const LEAF_Y = 9.75
const LEAF_RX = 3.6
const LEAF_RY = 5.2
const LEAF_ANGLES = [-135, -45, 45, 135]
const STEM = { x1: 16, y1: 15.2, x2: 20.3, y2: 26.2, width: 1.7 }

const leaves = LEAF_ANGLES.map((degrees) => {
    const angle = degrees * Math.PI / 180
    const sin = Math.sin(angle)
    const cos = Math.cos(angle)
    const offset = CENTER_Y - LEAF_Y
    return { x: CENTER_X + offset * sin, y: CENTER_Y - offset * cos, sin, cos }
})

const stemDx = STEM.x2 - STEM.x1
const stemDy = STEM.y2 - STEM.y1
const stemLengthSquared = stemDx ** 2 + stemDy ** 2

function insideClover(x, y) {
    for (const leaf of leaves) {
        const dx = x - leaf.x
        const dy = y - leaf.y
        const alongX = (dx * leaf.cos + dy * leaf.sin) / LEAF_RX
        const alongY = (-dx * leaf.sin + dy * leaf.cos) / LEAF_RY
        if (alongX ** 2 + alongY ** 2 <= 1) return true
    }

    const stemX = x - STEM.x1
    const stemY = y - STEM.y1
    const t = Math.max(0, Math.min(1, (stemX * stemDx + stemY * stemDy) / stemLengthSquared))
    return (stemX - t * stemDx) ** 2 + (stemY - t * stemDy) ** 2 <= (STEM.width / 2) ** 2
}

function insideRoundedRect(px, py, x, y, w, h, r) {
    if (px < x || px > x + w || py < y || py > y + h) return false
    const cx = Math.min(Math.max(px, x + r), x + w - r)
    const cy = Math.min(Math.max(py, y + r), y + h - r)
    return (px - cx) ** 2 + (py - cy) ** 2 <= r * r
}

// `inset` shrinks the artwork inside a full-bleed tile (maskable icons need a safe zone).
function render(size, { rounded = true, inset = 0 } = {}) {
    const pixels = Buffer.alloc(size * size * 4)
    const scale = size / 32
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            let tile = 0
            let leafSamples = 0
            let rimSamples = 0
            for (let sy = 0; sy < SUPERSAMPLE; sy++) {
                for (let sx = 0; sx < SUPERSAMPLE; sx++) {
                    const gx = (x + (sx + 0.5) / SUPERSAMPLE) / scale
                    const gy = (y + (sy + 0.5) / SUPERSAMPLE) / scale
                    if (!rounded || insideRoundedRect(gx, gy, 0, 0, 32, 32, 8)) {
                        tile += 1
                        if (rounded && !insideRoundedRect(gx, gy, 1, 1, 30, 30, 7)) rimSamples += 1
                    }
                    const ax = (gx - 16) / (1 - inset) + 16
                    const ay = (gy - 16) / (1 - inset) + 16
                    if (insideClover(ax, ay)) leafSamples += 1
                }
            }
            const samples = SUPERSAMPLE * SUPERSAMPLE
            const t = y / (size - 1)
            const leafShare = leafSamples / (tile || 1)
            const rimShare = rimSamples / (tile || 1)
            const color = TILE_TOP.map((start, i) => {
                const tileColor = start + (TILE_BOTTOM[i] - start) * t
                const leafColor = CLOVER_TOP[i] + (CLOVER_BOTTOM[i] - CLOVER_TOP[i]) * t
                return Math.round(tileColor * (1 - leafShare - rimShare) + leafColor * leafShare + RIM[i] * rimShare)
            })
            const offset = (y * size + x) * 4
            pixels[offset] = color[0]
            pixels[offset + 1] = color[1]
            pixels[offset + 2] = color[2]
            pixels[offset + 3] = Math.round((tile / samples) * 255)
        }
    }
    return encodePng(size, pixels)
}

const rgb = (color) => `rgb(${color.join(' ')})`

function renderSvg() {
    const petals = LEAF_ANGLES.map((angle) => `      <ellipse cx="${CENTER_X}" cy="${LEAF_Y}" rx="${LEAF_RX}" ry="${LEAF_RY}" transform="rotate(${angle} ${CENTER_X} ${CENTER_Y})"/>`).join('\n')
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="tile" x2="0" y2="32" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${rgb(TILE_TOP)}"/>
      <stop offset="1" stop-color="${rgb(TILE_BOTTOM)}"/>
    </linearGradient>
    <linearGradient id="clover" x2="0" y2="32" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${rgb(CLOVER_TOP)}"/>
      <stop offset="1" stop-color="${rgb(CLOVER_BOTTOM)}"/>
    </linearGradient>
    <clipPath id="petals">
${petals}
    </clipPath>
  </defs>
  <rect x="0.5" y="0.5" width="31" height="31" rx="7.5" fill="url(#tile)" stroke="${rgb(RIM)}"/>
  <path d="M${STEM.x1} ${STEM.y1} L${STEM.x2} ${STEM.y2}" stroke="url(#clover)" stroke-width="${STEM.width}" stroke-linecap="round"/>
  <rect width="32" height="32" fill="url(#clover)" clip-path="url(#petals)"/>
</svg>
`
}

function crc32(buffer) {
    let crc = ~0
    for (const byte of buffer) {
        crc ^= byte
        for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
    }
    return ~crc >>> 0
}

function chunk(type, data) {
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const body = Buffer.concat([Buffer.from(type), data])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(body))
    return Buffer.concat([length, body, crc])
}

function encodePng(size, rgba) {
    const header = Buffer.alloc(13)
    header.writeUInt32BE(size, 0)
    header.writeUInt32BE(size, 4)
    header[8] = 8 // bit depth
    header[9] = 6 // RGBA
    const rows = Buffer.alloc(size * (size * 4 + 1))
    for (let y = 0; y < size; y++) rgba.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', header),
        chunk('IDAT', deflateSync(rows, { level: 9 })),
        chunk('IEND', Buffer.alloc(0)),
    ])
}

const out = new URL('../public/icons/', import.meta.url)
mkdirSync(out, { recursive: true })
writeFileSync(new URL('../public/favicon.svg', import.meta.url), renderSvg())
writeFileSync(new URL('favicon-32.png', out), render(32))
writeFileSync(new URL('icon-192.png', out), render(192))
writeFileSync(new URL('icon-512.png', out), render(512))
writeFileSync(new URL('icon-maskable-512.png', out), render(512, { rounded: false, inset: 0.2 }))
writeFileSync(new URL('apple-touch-icon.png', out), render(180, { rounded: false, inset: 0.1 }))
console.log('icons written to public/icons')
