/**
 * Regenerate Kipu brand + PWA icons from the official WhatsApp logo reference.
 * Uses sharp: trim, crop mark, white→transparent, sized PNGs.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const publicDir = path.join(root, 'public')
const iconsDir = path.join(publicDir, 'icons')

const REF = path.join(
  process.env.USERPROFILE || '',
  '.cursor/projects/c-Users-DELL-OneDrive-Desktop-clothes-main/assets',
  'WhatsApp_Image_2026-11-29_at_3.55.55_AM-1ae12339-68e2-4b80-aef6-827f4ab1566c.jpg',
)
const GEN_MARK = path.join(
  process.env.USERPROFILE || '',
  '.cursor/projects/c-Users-DELL-OneDrive-Desktop-clothes-main/assets',
  'kipu-mark-clean.jpg',
)

const WHITE_THRESHOLD = 245

async function loadTrimmedRgba(inputPath, { threshold = WHITE_THRESHOLD } = {}) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const { width, height, channels } = info
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      // Content = not near-white
      if (r < threshold || g < threshold || b < threshold) {
        if (x < minX) minX = x
        if (y < minY) minY = y
        if (x > maxX) maxX = x
        if (y > maxY) maxY = y
      }
    }
  }

  if (maxX < 0) throw new Error(`No content found in ${inputPath}`)

  // Small padding so edges aren't clipped
  const pad = 4
  minX = Math.max(0, minX - pad)
  minY = Math.max(0, minY - pad)
  maxX = Math.min(width - 1, maxX + pad)
  maxY = Math.min(height - 1, maxY + pad)

  const cropW = maxX - minX + 1
  const cropH = maxY - minY + 1

  return sharp(inputPath)
    .extract({ left: minX, top: minY, width: cropW, height: cropH })
    .ensureAlpha()
    .png()
    .toBuffer({ resolveWithObject: true })
}

async function whiteToTransparent(pngBuffer, { threshold = WHITE_THRESHOLD } = {}) {
  const { data, info } = await sharp(pngBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const { width, height, channels } = info
  for (let i = 0; i < data.length; i += channels) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    if (r >= threshold && g >= threshold && b >= threshold) {
      data[i + 3] = 0
    }
  }

  return sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer()
}

async function fitOnCanvas(srcBuffer, size, { background, contentRatio = 0.72 } = {}) {
  const contentSize = Math.round(size * contentRatio)
  const resized = await sharp(srcBuffer)
    .resize(contentSize, contentSize, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer()

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background,
    },
  })
    .composite([{ input: resized, gravity: 'centre' }])
    .png()
    .toBuffer()
}

async function write(file, buffer) {
  const out = path.join(publicDir, file)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, buffer)
  const meta = await sharp(buffer).metadata()
  console.log(`wrote ${file} (${meta.width}x${meta.height}, ${buffer.length} bytes)`)
}

async function main() {
  if (!fs.existsSync(REF)) throw new Error(`Missing reference: ${REF}`)

  // Full logo from official reference — white bg (sidebar/login white pill)
  const fullTrimmed = await loadTrimmedRgba(REF)
  const fullWhite = await sharp(fullTrimmed.data)
    .flatten({ background: '#ffffff' })
    .png({ compressionLevel: 9, palette: false })
    .toBuffer()

  const fullTransparent = await whiteToTransparent(fullWhite, { threshold: 250 })

  await write('kipu-logo.png', await sharp(fullWhite).resize({ width: 1024, withoutEnlargement: true }).png().toBuffer())
  await write(
    'kipu-logo-640.png',
    await sharp(fullWhite).resize({ width: 640, withoutEnlargement: true }).png().toBuffer(),
  )
  // Transparent variant for dark surfaces if needed later
  await write('kipu-logo-transparent.png', await sharp(fullTransparent).resize({ width: 1024, withoutEnlargement: true }).png().toBuffer())

  // Mark: prefer generated clean mark if present; else crop left of full logo
  let markSrc
  if (fs.existsSync(GEN_MARK)) {
    const genTrim = await loadTrimmedRgba(GEN_MARK, { threshold: 235 })
    // Generated JPG may have gray checkerboard — treat near-gray as transparent too
    const { data, info } = await sharp(genTrim.data).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    for (let i = 0; i < data.length; i += info.channels) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      const nearGray = max - min < 18
      const nearWhite = r > 230 && g > 230 && b > 230
      const midGray = nearGray && r > 160 && r < 230
      if (nearWhite || midGray) data[i + 3] = 0
    }
    markSrc = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer()
  } else {
    // Crop left ~42% of full logo (K mark region), then trim + transparent
    const meta = await sharp(REF).metadata()
    const markCrop = await sharp(REF)
      .extract({
        left: 0,
        top: 0,
        width: Math.round(meta.width * 0.42),
        height: meta.height,
      })
      .toBuffer()
    const trimmed = await loadTrimmedRgba(markCrop)
    markSrc = await whiteToTransparent(trimmed.data)
  }

  // Square mark with transparent bg + modest padding
  const markMeta = await sharp(markSrc).metadata()
  const markSide = Math.max(markMeta.width, markMeta.height)
  const markPadded = await sharp({
    create: {
      width: markSide + Math.round(markSide * 0.12),
      height: markSide + Math.round(markSide * 0.12),
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: markSrc, gravity: 'centre' }])
    .png()
    .toBuffer()

  // Also a white-bg mark for navy sidebar collapsed chip
  const markWhiteBg = await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    },
  })
    .composite([
      {
        input: await sharp(markPadded)
          .resize(420, 420, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .png()
          .toBuffer(),
        gravity: 'centre',
      },
    ])
    .png()
    .toBuffer()

  await write('kipu-mark.png', markWhiteBg)
  await write(
    'kipu-mark-transparent.png',
    await sharp(markPadded).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(),
  )
  await write(
    'kipu-mark-128.png',
    await sharp(markWhiteBg).resize(128, 128).png().toBuffer(),
  )

  // Favicons
  await write('favicon-32.png', await sharp(markWhiteBg).resize(32, 32).png().toBuffer())
  await write('favicon-64.png', await sharp(markWhiteBg).resize(64, 64).png().toBuffer())

  // PWA icons — "any" with white bg; maskable with 20% safe zone
  fs.mkdirSync(iconsDir, { recursive: true })
  const any192 = await fitOnCanvas(markPadded, 192, {
    background: { r: 255, g: 255, b: 255, alpha: 1 },
    contentRatio: 0.78,
  })
  const any512 = await fitOnCanvas(markPadded, 512, {
    background: { r: 255, g: 255, b: 255, alpha: 1 },
    contentRatio: 0.78,
  })
  const maskable512 = await fitOnCanvas(markPadded, 512, {
    background: { r: 255, g: 255, b: 255, alpha: 1 },
    contentRatio: 0.62, // ~19% safe zone each side
  })
  const maskable192 = await fitOnCanvas(markPadded, 192, {
    background: { r: 255, g: 255, b: 255, alpha: 1 },
    contentRatio: 0.62,
  })

  await write('icons/icon-192.png', any192)
  await write('icons/icon-512.png', any512)
  await write('icons/icon-maskable-192.png', maskable192)
  await write('icons/icon-maskable-512.png', maskable512)
  await write(
    'icons/apple-touch-icon.png',
    await fitOnCanvas(markPadded, 180, {
      background: { r: 255, g: 255, b: 255, alpha: 1 },
      contentRatio: 0.78,
    }),
  )

  console.log('Brand assets regenerated.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
