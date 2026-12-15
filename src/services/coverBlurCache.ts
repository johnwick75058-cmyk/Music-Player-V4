interface BlurVariantPair {
  blurredCoverDataUrl: string
  ambientCoverDataUrl: string
}

const memoryBlurCache = new Map<string, BlurVariantPair>()
const inflightCache = new Map<string, Promise<BlurVariantPair | null>>()

/**
 * Fast separable 3-pass box blur approximating Gaussian blur on small offscreen canvases.
 * Works identically across all iOS WKWebView versions regardless of ctx.filter support.
 */
function boxBlurRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
  passes = 3,
): void {
  if (radius < 1) return
  const temp = new Uint8ClampedArray(data.length)
  const windowSize = radius * 2 + 1

  for (let pass = 0; pass < passes; pass++) {
    // Horizontal pass
    for (let y = 0; y < height; y++) {
      const rowOffset = y * width * 4
      let rSum = 0
      let gSum = 0
      let bSum = 0
      let aSum = 0

      for (let k = -radius; k <= radius; k++) {
        const cx = Math.max(0, Math.min(width - 1, k))
        const idx = rowOffset + cx * 4
        rSum += data[idx]
        gSum += data[idx + 1]
        bSum += data[idx + 2]
        aSum += data[idx + 3]
      }

      for (let x = 0; x < width; x++) {
        const outIdx = rowOffset + x * 4
        temp[outIdx] = (rSum / windowSize) | 0
        temp[outIdx + 1] = (gSum / windowSize) | 0
        temp[outIdx + 2] = (bSum / windowSize) | 0
        temp[outIdx + 3] = (aSum / windowSize) | 0

        const removeX = Math.max(0, x - radius)
        const addX = Math.min(width - 1, x + radius + 1)
        const rIdx = rowOffset + removeX * 4
        const aIdx = rowOffset + addX * 4

        rSum += data[aIdx] - data[rIdx]
        gSum += data[aIdx + 1] - data[rIdx + 1]
        bSum += data[aIdx + 2] - data[rIdx + 2]
        aSum += data[aIdx + 3] - data[rIdx + 3]
      }
    }

    // Vertical pass
    for (let x = 0; x < width; x++) {
      let rSum = 0
      let gSum = 0
      let bSum = 0
      let aSum = 0

      for (let k = -radius; k <= radius; k++) {
        const cy = Math.max(0, Math.min(height - 1, k))
        const idx = (cy * width + x) * 4
        rSum += temp[idx]
        gSum += temp[idx + 1]
        bSum += temp[idx + 2]
        aSum += temp[idx + 3]
      }

      for (let y = 0; y < height; y++) {
        const outIdx = (y * width + x) * 4
        data[outIdx] = (rSum / windowSize) | 0
        data[outIdx + 1] = (gSum / windowSize) | 0
        data[outIdx + 2] = (bSum / windowSize) | 0
        data[outIdx + 3] = (aSum / windowSize) | 0

        const removeY = Math.max(0, y - radius)
        const addY = Math.min(height - 1, y + radius + 1)
        const rIdx = (removeY * width + x) * 4
        const aIdx = (addY * width + x) * 4

        rSum += temp[aIdx] - temp[rIdx]
        gSum += temp[aIdx + 1] - temp[rIdx + 1]
        bSum += temp[aIdx + 2] - temp[rIdx + 2]
        aSum += temp[aIdx + 3] - temp[rIdx + 3]
      }
    }
  }
}

function boostSaturationRgba(data: Uint8ClampedArray, factor: number): void {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const lum = 0.299 * r + 0.587 * g + 0.114 * b
    data[i] = Math.max(0, Math.min(255, (lum + (r - lum) * factor) | 0))
    data[i + 1] = Math.max(0, Math.min(255, (lum + (g - lum) * factor) | 0))
    data[i + 2] = Math.max(0, Math.min(255, (lum + (b - lum) * factor) | 0))
  }
}

function softenCreamyRgba(data: Uint8ClampedArray, lift = 0.06): void {
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.min(255, (data[i] + (255 - data[i]) * lift) | 0)
    data[i + 1] = Math.min(255, (data[i + 1] + (255 - data[i + 1]) * lift) | 0)
    data[i + 2] = Math.min(255, (data[i + 2] + (255 - data[i + 2]) * lift) | 0)
  }
}

function loadHtmlImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

export async function generatePreblurredVariants(
  cacheKey: string,
  coverDataUrl: string | null,
): Promise<BlurVariantPair | null> {
  if (!coverDataUrl) return null

  const hit = memoryBlurCache.get(cacheKey)
  if (hit) return hit

  const pending = inflightCache.get(cacheKey)
  if (pending) return pending

  const promise = (async (): Promise<BlurVariantPair | null> => {
    try {
      const img = await loadHtmlImage(coverDataUrl)
      if (!img) return null

      // 1. 160x160 soft creamy depth-of-field pre-blurred cover for carousel slides
      const cardSize = 160
      const cardCanvas = document.createElement('canvas')
      cardCanvas.width = cardSize
      cardCanvas.height = cardSize
      const cardCtx = cardCanvas.getContext('2d')
      if (!cardCtx) return null
      cardCtx.drawImage(img, 0, 0, cardSize, cardSize)
      const cardImgData = cardCtx.getImageData(0, 0, cardSize, cardSize)
      softenCreamyRgba(cardImgData.data, 0.04)
      boxBlurRgba(cardImgData.data, cardSize, cardSize, 12, 4)
      cardCtx.putImageData(cardImgData, 0, 0)
      const blurredCoverDataUrl = cardCanvas.toDataURL('image/jpeg', 0.88)

      // 2. 128x128 ultra-creamy, heavily blurred texture for previews & ambient backdrop
      const ambSize = 128
      const ambCanvas = document.createElement('canvas')
      ambCanvas.width = ambSize
      ambCanvas.height = ambSize
      const ambCtx = ambCanvas.getContext('2d')
      if (!ambCtx) return null
      ambCtx.drawImage(img, 0, 0, ambSize, ambSize)
      const ambImgData = ambCtx.getImageData(0, 0, ambSize, ambSize)
      boostSaturationRgba(ambImgData.data, 1.42)
      softenCreamyRgba(ambImgData.data, 0.07)
      boxBlurRgba(ambImgData.data, ambSize, ambSize, 18, 4)
      ambCtx.putImageData(ambImgData, 0, 0)
      const ambientCoverDataUrl = ambCanvas.toDataURL('image/jpeg', 0.85)

      const pair = { blurredCoverDataUrl, ambientCoverDataUrl }
      memoryBlurCache.set(cacheKey, pair)
      return pair
    } catch {
      return null
    } finally {
      inflightCache.delete(cacheKey)
    }
  })()

  inflightCache.set(cacheKey, promise)
  return promise
}

export function getCachedBlurVariants(cacheKey: string): BlurVariantPair | null {
  return memoryBlurCache.get(cacheKey) ?? null
}

export function seedBlurCache(cacheKey: string, pair: BlurVariantPair): void {
  memoryBlurCache.set(cacheKey, pair)
}
