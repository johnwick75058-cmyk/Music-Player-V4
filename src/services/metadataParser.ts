import type { TrackRecord } from '../types/music.ts'
import { hashAccentColor } from '../utils/format.ts'
import { generatePreblurredVariants } from './coverBlurCache.ts'

interface ParsedTags {
  title?: string
  artist?: string
  album?: string
  coverBlob?: Blob | null
}

let sharedAudioCtx: AudioContext | null = null

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    sharedAudioCtx = new AudioCtx()
  }
  return sharedAudioCtx
}

function readUint24BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 16) | (bytes[offset + 1] << 8) | bytes[offset + 2]
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  )
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  )
}

function readSynchsafe32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] & 0x7f) << 21) |
    ((bytes[offset + 1] & 0x7f) << 14) |
    ((bytes[offset + 2] & 0x7f) << 7) |
    (bytes[offset + 3] & 0x7f)
  )
}

function asciiAt(bytes: Uint8Array, offset: number, length: number): string {
  let out = ''
  const end = Math.min(bytes.length, offset + length)
  for (let i = offset; i < end; i++) {
    out += String.fromCharCode(bytes[i])
  }
  return out
}

function decodeLatin1(bytes: Uint8Array): string {
  try {
    return new TextDecoder('iso-8859-1').decode(bytes)
  } catch {
    let out = ''
    for (let i = 0; i < bytes.length; i++) {
      out += String.fromCharCode(bytes[i])
    }
    return out
  }
}

function decodeUtf16(bytes: Uint8Array, bigEndianDefault = false): string {
  if (bytes.length < 2) return ''
  let offset = 0
  let littleEndian = !bigEndianDefault
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    littleEndian = true
    offset = 2
  } else if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    littleEndian = false
    offset = 2
  }
  const view = bytes.subarray(offset)
  try {
    return new TextDecoder(littleEndian ? 'utf-16le' : 'utf-16be').decode(view)
  } catch {
    let out = ''
    for (let i = 0; i + 1 < view.length; i += 2) {
      const code = littleEndian ? view[i] | (view[i + 1] << 8) : (view[i] << 8) | view[i + 1]
      if (code === 0) break
      out += String.fromCharCode(code)
    }
    return out
  }
}

function decodeId3Text(payload: Uint8Array): string {
  if (payload.length === 0) return ''
  const encoding = payload[0]
  const data = payload.subarray(1)
  let decoded = ''
  if (encoding === 0) {
    decoded = decodeLatin1(data)
  } else if (encoding === 1) {
    decoded = decodeUtf16(data, false)
  } else if (encoding === 2) {
    decoded = decodeUtf16(data, true)
  } else if (encoding === 3) {
    decoded = new TextDecoder('utf-8').decode(data)
  } else {
    decoded = new TextDecoder('utf-8').decode(payload)
  }
  return decoded.replace(/\0+$/g, '').replace(/\0/g, ' ').trim()
}

function deunsync(bytes: Uint8Array): Uint8Array {
  const out: number[] = []
  for (let i = 0; i < bytes.length; i++) {
    out.push(bytes[i])
    if (bytes[i] === 0xff && i + 1 < bytes.length && bytes[i + 1] === 0x00) {
      i++
    }
  }
  return new Uint8Array(out)
}

function sniffImageMime(bytes: Uint8Array, declaredMime?: string): string {
  if (bytes.length >= 4) {
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      return 'image/png'
    }
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return 'image/jpeg'
    }
    if (
      bytes.length >= 12 &&
      asciiAt(bytes, 0, 4) === 'RIFF' &&
      asciiAt(bytes, 8, 4) === 'WEBP'
    ) {
      return 'image/webp'
    }
    if (asciiAt(bytes, 0, 3) === 'GIF') {
      return 'image/gif'
    }
  }
  if (declaredMime && declaredMime.includes('/')) {
    return declaredMime.toLowerCase() === 'image/jpg' ? 'image/jpeg' : declaredMime.toLowerCase()
  }
  return 'image/jpeg'
}

function parseId3Picture(payload: Uint8Array, isV22: boolean): { blob: Blob | null; picType: number } {
  if (payload.length < 6) return { blob: null, picType: 0 }
  const encoding = payload[0]
  let pos = 1
  let declaredMime = ''

  if (isV22) {
    const fmt = asciiAt(payload, pos, 3).toUpperCase()
    pos += 3
    declaredMime = fmt === 'PNG' ? 'image/png' : 'image/jpeg'
  } else {
    let mimeEnd = pos
    while (mimeEnd < payload.length && payload[mimeEnd] !== 0) {
      mimeEnd++
    }
    declaredMime = decodeLatin1(payload.subarray(pos, mimeEnd))
    pos = mimeEnd + 1
  }

  if (pos >= payload.length) return { blob: null, picType: 0 }
  const picType = payload[pos]
  pos += 1

  if (encoding === 1 || encoding === 2) {
    while (pos + 1 < payload.length) {
      if (payload[pos] === 0 && payload[pos + 1] === 0) {
        pos += 2
        break
      }
      pos += 2
    }
  } else {
    while (pos < payload.length && payload[pos] !== 0) {
      pos++
    }
    pos += 1
  }

  if (pos >= payload.length) return { blob: null, picType }
  const imgBytes = payload.subarray(pos)
  if (imgBytes.length < 16) return { blob: null, picType }
  const mime = sniffImageMime(imgBytes, declaredMime)
  return {
    blob: new Blob([new Uint8Array(imgBytes)], { type: mime }),
    picType,
  }
}

function parseId3v2(bytes: Uint8Array): ParsedTags {
  if (bytes.length < 10 || asciiAt(bytes, 0, 3) !== 'ID3') return {}
  const version = bytes[3]
  const flags = bytes[5]
  const tagSize = readSynchsafe32(bytes, 6)
  const tagEnd = Math.min(bytes.length, 10 + tagSize)
  const globalUnsync = (flags & 0x80) !== 0

  let pos = 10
  if (version >= 3 && (flags & 0x40) !== 0 && pos + 4 <= tagEnd) {
    const extSize = version === 4 ? readSynchsafe32(bytes, pos) : readUint32BE(bytes, pos) + 4
    pos += Math.max(4, extSize)
  }

  const tags: ParsedTags = {}
  let bestPicPriority = -1

  while (pos < tagEnd) {
    if (bytes[pos] === 0) break

    let frameId = ''
    let frameSize = 0
    let frameFlags = 0
    let headerSize = 10

    if (version === 2) {
      if (pos + 6 > tagEnd) break
      frameId = asciiAt(bytes, pos, 3)
      frameSize = readUint24BE(bytes, pos + 3)
      headerSize = 6
    } else {
      if (pos + 10 > tagEnd) break
      frameId = asciiAt(bytes, pos, 4)
      frameSize = version === 4 ? readSynchsafe32(bytes, pos + 4) : readUint32BE(bytes, pos + 4)
      frameFlags = (bytes[pos + 8] << 8) | bytes[pos + 9]
    }

    if (!/^[A-Z0-9]{3,4}$/.test(frameId) || frameSize <= 0) break
    const dataStart = pos + headerSize
    const dataEnd = Math.min(tagEnd, dataStart + frameSize)
    if (dataStart >= tagEnd) break

    let frameData = bytes.subarray(dataStart, dataEnd)

    if (version === 4) {
      const hasDataLength = (frameFlags & 0x0001) !== 0
      const frameUnsync = (frameFlags & 0x0002) !== 0
      if (hasDataLength && frameData.length > 4) {
        frameData = frameData.subarray(4)
      }
      if (frameUnsync || globalUnsync) {
        frameData = deunsync(frameData)
      }
    } else if (globalUnsync) {
      frameData = deunsync(frameData)
    }

    if (frameId === 'TIT2' || frameId === 'TT2') {
      const v = decodeId3Text(frameData)
      if (v) tags.title = v
    } else if (frameId === 'TPE1' || frameId === 'TP1') {
      const v = decodeId3Text(frameData)
      if (v) tags.artist = v
    } else if (frameId === 'TALB' || frameId === 'TAL') {
      const v = decodeId3Text(frameData)
      if (v) tags.album = v
    } else if (frameId === 'TPE2' || frameId === 'TP2') {
      if (!tags.artist) {
        const v = decodeId3Text(frameData)
        if (v) tags.artist = v
      }
    } else if (frameId === 'APIC' || frameId === 'PIC') {
      const { blob, picType } = parseId3Picture(frameData, version === 2)
      if (blob) {
        const priority = picType === 3 ? 2 : 1
        if (priority > bestPicPriority) {
          bestPicPriority = priority
          tags.coverBlob = blob
        }
      }
    }

    pos = dataEnd
  }

  return tags
}

function parseId3v1(bytes: Uint8Array): ParsedTags {
  if (bytes.length < 128) return {}
  const base = bytes.length - 128
  if (asciiAt(bytes, base, 3) !== 'TAG') return {}
  const clean = (start: number, len: number) =>
    decodeLatin1(bytes.subarray(base + start, base + start + len))
      .replace(/\0+.*$/g, '')
      .trim()

  const title = clean(3, 30)
  const artist = clean(33, 30)
  const album = clean(63, 30)
  return {
    title: title || undefined,
    artist: artist || undefined,
    album: album || undefined,
  }
}

function findMp4Box(
  bytes: Uint8Array,
  start: number,
  end: number,
  targetName: string,
): { start: number; contentStart: number; end: number } | null {
  let pos = start
  while (pos + 8 <= end) {
    const size32 = readUint32BE(bytes, pos)
    const name = asciiAt(bytes, pos + 4, 4)
    let boxSize = size32
    let headerLen = 8
    if (size32 === 1 && pos + 16 <= end) {
      const high = readUint32BE(bytes, pos + 8)
      const low = readUint32BE(bytes, pos + 12)
      boxSize = high * 4294967296 + low
      headerLen = 16
    } else if (size32 === 0) {
      boxSize = end - pos
    }
    if (boxSize < headerLen || pos + boxSize > end) break
    if (name === targetName) {
      return { start: pos, contentStart: pos + headerLen, end: pos + boxSize }
    }
    pos += boxSize
  }
  return null
}

function parseMp4Tags(bytes: Uint8Array): ParsedTags {
  const moov = findMp4Box(bytes, 0, bytes.length, 'moov')
  if (!moov) return {}

  let ilst: { contentStart: number; end: number } | null = null
  const udta = findMp4Box(bytes, moov.contentStart, moov.end, 'udta')
  if (udta) {
    const meta = findMp4Box(bytes, udta.contentStart, udta.end, 'meta')
    if (meta && meta.contentStart + 4 <= meta.end) {
      ilst = findMp4Box(bytes, meta.contentStart + 4, meta.end, 'ilst')
    }
  }
  if (!ilst) {
    const meta = findMp4Box(bytes, moov.contentStart, moov.end, 'meta')
    if (meta && meta.contentStart + 4 <= meta.end) {
      ilst = findMp4Box(bytes, meta.contentStart + 4, meta.end, 'ilst')
    }
  }
  if (!ilst) return {}

  const tags: ParsedTags = {}
  let pos = ilst.contentStart

  while (pos + 8 <= ilst.end) {
    const itemSize = readUint32BE(bytes, pos)
    if (itemSize < 8 || pos + itemSize > ilst.end) break

    const b0 = bytes[pos + 4]
    const rest = asciiAt(bytes, pos + 5, 3)
    const key = (b0 === 0xa9 ? '@' : String.fromCharCode(b0)) + rest

    const dataBox = findMp4Box(bytes, pos + 8, pos + itemSize, 'data')
    if (dataBox && dataBox.contentStart + 8 <= dataBox.end) {
      const dataType = readUint32BE(bytes, dataBox.contentStart)
      const payload = bytes.subarray(dataBox.contentStart + 8, dataBox.end)
      if (key === '@nam') {
        tags.title =
          dataType === 2 ? decodeUtf16(payload, true) : new TextDecoder('utf-8').decode(payload)
        tags.title = tags.title.trim()
      } else if (key === '@ART' || (key === 'aART' && !tags.artist)) {
        const val =
          dataType === 2 ? decodeUtf16(payload, true) : new TextDecoder('utf-8').decode(payload)
        tags.artist = val.trim()
      } else if (key === '@alb') {
        const val =
          dataType === 2 ? decodeUtf16(payload, true) : new TextDecoder('utf-8').decode(payload)
        tags.album = val.trim()
      } else if (key === 'covr' && !tags.coverBlob && payload.length > 16) {
        const mime =
          dataType === 14
            ? 'image/png'
            : dataType === 13
              ? 'image/jpeg'
              : sniffImageMime(payload)
        tags.coverBlob = new Blob([new Uint8Array(payload)], { type: mime })
      }
    }
    pos += itemSize
  }

  return tags
}

function parseFlacTags(bytes: Uint8Array): ParsedTags {
  if (bytes.length < 8 || asciiAt(bytes, 0, 4) !== 'fLaC') return {}
  const tags: ParsedTags = {}
  let pos = 4

  while (pos + 4 <= bytes.length) {
    const header = bytes[pos]
    const isLast = (header & 0x80) !== 0
    const blockType = header & 0x7f
    const blockSize = readUint24BE(bytes, pos + 1)
    const start = pos + 4
    const end = Math.min(bytes.length, start + blockSize)

    if (blockType === 4 && start + 8 <= end) {
      // Vorbis comment
      let p = start
      const vendorLen = readUint32LE(bytes, p)
      p += 4 + vendorLen
      if (p + 4 <= end) {
        const count = readUint32LE(bytes, p)
        p += 4
        for (let i = 0; i < count && p + 4 <= end; i++) {
          const cLen = readUint32LE(bytes, p)
          p += 4
          if (p + cLen > end) break
          const entry = new TextDecoder('utf-8').decode(bytes.subarray(p, p + cLen))
          p += cLen
          const eq = entry.indexOf('=')
          if (eq > 0) {
            const k = entry.slice(0, eq).toUpperCase()
            const v = entry.slice(eq + 1).trim()
            if (k === 'TITLE' && v) tags.title = v
            else if (k === 'ARTIST' && v) tags.artist = v
            else if (k === 'ALBUM' && v) tags.album = v
          }
        }
      }
    } else if (blockType === 6 && start + 32 <= end && !tags.coverBlob) {
      // Picture block
      let p = start + 4 // skip picture type
      const mimeLen = readUint32BE(bytes, p)
      p += 4
      const mime = asciiAt(bytes, p, mimeLen)
      p += mimeLen
      if (p + 4 <= end) {
        const descLen = readUint32BE(bytes, p)
        p += 4 + descLen + 16 // skip w, h, depth, colors
        if (p + 4 <= end) {
          const picLen = readUint32BE(bytes, p)
          p += 4
          if (p + picLen <= end && picLen > 16) {
            const img = bytes.subarray(p, p + picLen)
            tags.coverBlob = new Blob([new Uint8Array(img)], {
              type: sniffImageMime(img, mime),
            })
          }
        }
      }
    }

    pos = end
    if (isLast) break
  }

  return tags
}

function parseWavTags(bytes: Uint8Array): ParsedTags {
  if (bytes.length < 12 || asciiAt(bytes, 0, 4) !== 'RIFF' || asciiAt(bytes, 8, 4) !== 'WAVE') {
    return {}
  }
  const tags: ParsedTags = {}
  let pos = 12
  while (pos + 8 <= bytes.length) {
    const id = asciiAt(bytes, pos, 4)
    const size = readUint32LE(bytes, pos + 4)
    const start = pos + 8
    const end = Math.min(bytes.length, start + size)

    if (id === 'LIST' && start + 4 <= end && asciiAt(bytes, start, 4) === 'INFO') {
      let sub = start + 4
      while (sub + 8 <= end) {
        const sid = asciiAt(bytes, sub, 4)
        const sSize = readUint32LE(bytes, sub + 4)
        const sStart = sub + 8
        const sEnd = Math.min(end, sStart + sSize)
        const text = new TextDecoder('utf-8')
          .decode(bytes.subarray(sStart, sEnd))
          .replace(/\0+$/g, '')
          .trim()
        if (sid === 'INAM' && text) tags.title = text
        else if (sid === 'IART' && text) tags.artist = text
        else if (sid === 'IPRD' && text) tags.album = text
        sub = sEnd + (sSize % 2)
      }
    } else if (id === 'id3 ' || id === 'ID3 ') {
      const embedded = parseId3v2(bytes.subarray(start, end))
      Object.assign(tags, {
        title: embedded.title ?? tags.title,
        artist: embedded.artist ?? tags.artist,
        album: embedded.album ?? tags.album,
        coverBlob: embedded.coverBlob ?? tags.coverBlob,
      })
    }

    pos = end + (size % 2)
  }
  return tags
}

function fallbackMetadataFromFilename(fileName: string): { title: string; artist: string } {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '').replace(/_/g, ' ').trim()
  const withoutTrackPrefix = withoutExt.replace(/^\d{1,3}\s*[.\-_]\s*/, '').trim()
  const parts = withoutTrackPrefix.split(/\s+[-—–]\s+/)
  if (parts.length >= 2 && parts[0].trim() && parts[1].trim()) {
    return {
      artist: parts[0].trim(),
      title: parts.slice(1).join(' - ').trim(),
    }
  }
  return {
    title: withoutTrackPrefix || withoutExt || 'Untitled Track',
    artist: 'Local Library',
  }
}

function detectFormatLabel(fileName: string, mimeType: string, bytes: Uint8Array): string {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? ''
  if (asciiAt(bytes, 0, 4) === 'fLaC' || ext === 'flac') return 'FLAC · Lossless'
  if (asciiAt(bytes, 0, 4) === 'RIFF' || ext === 'wav') return 'WAV · PCM'
  if (asciiAt(bytes, 4, 4) === 'ftyp' || ext === 'm4a' || ext === 'mp4') return 'M4A · AAC'
  if (asciiAt(bytes, 0, 4) === 'OggS' || ext === 'ogg') return 'OGG · Vorbis'
  if (ext === 'aac') return 'AAC · Audio'
  if (ext === 'mp3' || asciiAt(bytes, 0, 3) === 'ID3' || mimeType.includes('mpeg')) {
    return 'MP3 · MPEG'
  }
  return ext ? ext.toUpperCase() : 'Audio'
}

async function probeAudioTechnicalSpecs(
  file: File,
  buffer: ArrayBuffer,
): Promise<{ duration: number; sampleRate: number | null; channels: number | null }> {
  // Use Web Audio API for exact sampleRate, channels, and duration on reasonably sized files
  if (buffer.byteLength <= 80 * 1024 * 1024) {
    const ctx = getSharedAudioContext()
    if (ctx) {
      try {
        const decoded = await ctx.decodeAudioData(buffer.slice(0))
        if (decoded && Number.isFinite(decoded.duration) && decoded.duration > 0) {
          return {
            duration: decoded.duration,
            sampleRate: decoded.sampleRate,
            channels: decoded.numberOfChannels,
          }
        }
      } catch {
        // Fallback to HTMLAudioElement below if Web Audio cannot decode this variant
      }
    }
  }

  // Fallback via HTMLAudioElement metadata
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const el = new Audio()
    el.preload = 'metadata'
    const cleanup = () => {
      el.removeAttribute('src')
      el.load()
      URL.revokeObjectURL(url)
    }
    const timer = window.setTimeout(() => {
      cleanup()
      resolve({ duration: 0, sampleRate: null, channels: null })
    }, 4500)

    el.onloadedmetadata = () => {
      window.clearTimeout(timer)
      const dur = Number.isFinite(el.duration) ? el.duration : 0
      cleanup()
      resolve({ duration: dur, sampleRate: null, channels: null })
    }
    el.onerror = () => {
      window.clearTimeout(timer)
      cleanup()
      resolve({ duration: 0, sampleRate: null, channels: null })
    }
    el.src = url
  })
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

async function processCoverArt(
  coverBlob: Blob,
  fallbackAccent: string,
): Promise<{ coverDataUrl: string | null; accentColor: string }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(coverBlob)
    const img = new Image()
    img.onload = () => {
      try {
        const maxDim = 512
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          URL.revokeObjectURL(url)
          resolve({ coverDataUrl: null, accentColor: fallbackAccent })
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88)

        // Sample 16x16 grid to determine vibrant accent color
        const sampleCanvas = document.createElement('canvas')
        sampleCanvas.width = 16
        sampleCanvas.height = 16
        const sCtx = sampleCanvas.getContext('2d')
        let accent = fallbackAccent
        if (sCtx) {
          sCtx.drawImage(img, 0, 0, 16, 16)
          const pixels = sCtx.getImageData(0, 0, 16, 16).data
          let bestScore = -1
          let rSum = 0
          let gSum = 0
          let bSum = 0
          let count = 0
          for (let i = 0; i < pixels.length; i += 4) {
            const r = pixels[i]
            const g = pixels[i + 1]
            const b = pixels[i + 2]
            const max = Math.max(r, g, b)
            const min = Math.min(r, g, b)
            const sat = max === 0 ? 0 : (max - min) / max
            const lum = (r + g + b) / 3
            if (lum > 30 && lum < 230) {
              const score = sat * 2 + (1 - Math.abs(lum - 135) / 135)
              if (score > bestScore) {
                bestScore = score
                accent = rgbToHex(r, g, b)
              }
            }
            rSum += r
            gSum += g
            bSum += b
            count++
          }
          if (bestScore < 0.15 && count > 0) {
            accent = rgbToHex(rSum / count, gSum / count, bSum / count)
          }
        }
        URL.revokeObjectURL(url)
        resolve({ coverDataUrl: dataUrl, accentColor: accent })
      } catch {
        URL.revokeObjectURL(url)
        resolve({ coverDataUrl: null, accentColor: fallbackAccent })
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve({ coverDataUrl: null, accentColor: fallbackAccent })
    }
    img.src = url
  })
}

async function generateFallbackArtwork(
  title: string,
  artist: string,
  accent: string,
): Promise<{ coverBlob: Blob | null; coverDataUrl: string | null }> {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return { coverBlob: null, coverDataUrl: null }

  const bgGrad = ctx.createLinearGradient(0, 0, size, size)
  bgGrad.addColorStop(0, '#0b1020')
  bgGrad.addColorStop(0.52, accent)
  bgGrad.addColorStop(1, '#090b14')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, size, size)

  const orb1 = ctx.createRadialGradient(size * 0.28, size * 0.26, 10, size * 0.28, size * 0.26, 260)
  orb1.addColorStop(0, 'rgba(255,255,255,0.42)')
  orb1.addColorStop(0.45, `${accent}88`)
  orb1.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = orb1
  ctx.fillRect(0, 0, size, size)

  const orb2 = ctx.createRadialGradient(size * 0.78, size * 0.78, 10, size * 0.78, size * 0.78, 250)
  orb2.addColorStop(0, 'rgba(255,255,255,0.22)')
  orb2.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = orb2
  ctx.fillRect(0, 0, size, size)

  // Subtle concentric glass lens rings
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(size * 0.5, size * 0.5, 132, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255,255,255,0.10)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(size * 0.5, size * 0.5, 178, 0, Math.PI * 2)
  ctx.stroke()

  // Clean monogram
  const initials = (title.trim()[0] || 'G').toUpperCase()
  ctx.fillStyle = 'rgba(255,255,255,0.88)'
  ctx.font = '600 96px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(initials, size * 0.5, size * 0.48)

  ctx.fillStyle = 'rgba(255,255,255,0.58)'
  ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif'
  ctx.fillText(artist.slice(0, 26), size * 0.5, size * 0.76)

  const dataUrl = canvas.toDataURL('image/jpeg', 0.88)
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), 'image/jpeg', 0.88))
  return { coverBlob: blob, coverDataUrl: dataUrl }
}

export async function parseAudioFileToTrack(file: File, indexOffset = 0): Promise<TrackRecord> {
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)

  let parsed: ParsedTags = {}
  if (asciiAt(bytes, 0, 3) === 'ID3') {
    parsed = parseId3v2(bytes)
  } else if (asciiAt(bytes, 4, 4) === 'ftyp') {
    parsed = parseMp4Tags(bytes)
  } else if (asciiAt(bytes, 0, 4) === 'fLaC') {
    parsed = parseFlacTags(bytes)
  } else if (asciiAt(bytes, 0, 4) === 'RIFF' && asciiAt(bytes, 8, 4) === 'WAVE') {
    parsed = parseWavTags(bytes)
  }

  if (!parsed.title && !parsed.artist) {
    const v1 = parseId3v1(bytes)
    parsed = {
      title: parsed.title || v1.title,
      artist: parsed.artist || v1.artist,
      album: parsed.album || v1.album,
      coverBlob: parsed.coverBlob,
    }
  }

  const fallback = fallbackMetadataFromFilename(file.name)
  const title = parsed.title?.trim() || fallback.title
  const artist = parsed.artist?.trim() || fallback.artist
  const album = parsed.album?.trim() || 'Offline Collection'

  const specs = await probeAudioTechnicalSpecs(file, buffer)
  const estimatedBitrateKbps =
    specs.duration > 0 ? Math.max(1, Math.round((file.size * 8) / specs.duration / 1000)) : null

  const seedAccent = hashAccentColor(`${title}-${artist}`)
  let coverBlob: Blob | null = parsed.coverBlob ?? null
  let coverDataUrl: string | null = null
  let accentColor = seedAccent

  if (coverBlob) {
    const processed = await processCoverArt(coverBlob, seedAccent)
    coverDataUrl = processed.coverDataUrl
    accentColor = processed.accentColor
  }

  if (!coverDataUrl) {
    const generated = await generateFallbackArtwork(title, artist, seedAccent)
    coverBlob = generated.coverBlob
    coverDataUrl = generated.coverDataUrl
  }

  const id =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `track-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`

  const blurVariants = await generatePreblurredVariants(id, coverDataUrl)

  return {
    id,
    title,
    artist,
    album,
    fileName: file.name,
    mimeType: file.type || 'audio/mpeg',
    formatLabel: detectFormatLabel(file.name, file.type, bytes),
    fileSize: file.size,
    duration: specs.duration,
    sampleRate: specs.sampleRate,
    channels: specs.channels,
    estimatedBitrateKbps,
    dateImported: Date.now() + indexOffset,
    audioBlob: file,
    coverBlob,
    coverDataUrl,
    blurredCoverDataUrl: blurVariants?.blurredCoverDataUrl ?? null,
    ambientCoverDataUrl: blurVariants?.ambientCoverDataUrl ?? null,
    accentColor,
  }
}
