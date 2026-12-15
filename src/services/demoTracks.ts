import type { TrackRecord } from '../types/music.ts'
import { generatePreblurredVariants } from './coverBlurCache.ts'

interface DemoTrackBlueprint {
  id: string
  title: string
  artist: string
  album: string
  fileName: string
  accentColor: string
  palette: [string, string, string]
  frequencies: number[]
  pulseHz: number
  durationSec: number
}

const DEMO_BLUEPRINTS: DemoTrackBlueprint[] = [
  {
    id: 'demo-crimson-velvet-horizon',
    title: 'Velvet Horizon',
    artist: 'Kaelen Voss',
    album: 'Crimson Sessions',
    fileName: 'Kaelen Voss - Velvet Horizon.wav',
    accentColor: '#e11d48',
    palette: ['#4c0519', '#be123c', '#fb7185'],
    frequencies: [220, 277.18, 329.63, 415.3], // A major 7 lush pad
    pulseHz: 0.45,
    durationSec: 16,
  },
  {
    id: 'demo-violet-nocturne-glass',
    title: 'Nocturne Glass',
    artist: 'Lyra Sterling',
    album: 'Twilight Refraction',
    fileName: 'Lyra Sterling - Nocturne Glass.wav',
    accentColor: '#8b5cf6',
    palette: ['#1e1b4b', '#6d28d9', '#c084fc'],
    frequencies: [196, 233.08, 293.66, 349.23], // Gm7 dreamy pad
    pulseHz: 0.38,
    durationSec: 16,
  },
  {
    id: 'demo-sky-cerulean-drift',
    title: 'Cerulean Drift',
    artist: 'Aether & Tide',
    album: 'Open Atmosphere',
    fileName: 'Aether & Tide - Cerulean Drift.wav',
    accentColor: '#0ea5e9',
    palette: ['#082f49', '#0284c7', '#67e8f9'],
    frequencies: [261.63, 329.63, 392.0, 493.88], // Cmaj7 crisp air
    pulseHz: 0.52,
    durationSec: 16,
  },
  {
    id: 'demo-sunset-solstice-echo',
    title: 'Solstice Echo',
    artist: 'Soren Vale',
    album: 'Golden Hour',
    fileName: 'Soren Vale - Solstice Echo.wav',
    accentColor: '#f59e0b',
    palette: ['#451a03', '#d97706', '#fde047'],
    frequencies: [174.61, 220, 261.63, 329.63], // Fmaj7 warm sunset
    pulseHz: 0.41,
    durationSec: 16,
  },
]

function encodeStereoWavBlob(
  durationSec: number,
  frequencies: number[],
  pulseHz: number,
): { blob: Blob; sampleRate: number; channels: number } {
  const sampleRate = 44100
  const channels = 2
  const totalSamples = Math.floor(durationSec * sampleRate)
  const dataBytes = totalSamples * channels * 2
  const buffer = new ArrayBuffer(44 + dataBytes)
  const view = new DataView(buffer)

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }

  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + dataBytes, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, channels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * channels * 2, true)
  view.setUint16(32, channels * 2, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, dataBytes, true)

  let offset = 44
  const fadeSamples = Math.floor(sampleRate * 0.9)

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate
    const envIn = i < fadeSamples ? i / fadeSamples : 1
    const envOut = i > totalSamples - fadeSamples ? (totalSamples - i) / fadeSamples : 1
    const envelope = Math.min(envIn, envOut)
    const shimmer = 0.72 + 0.28 * Math.sin(2 * Math.PI * pulseHz * t)

    let left = 0
    let right = 0

    for (let k = 0; k < frequencies.length; k++) {
      const f = frequencies[k]
      const detune = 1 + (k % 2 === 0 ? 0.0022 : -0.0022)
      const weight = 0.24 / frequencies.length
      const pan = (k / (frequencies.length - 1)) * 0.7 + 0.15
      const toneL =
        Math.sin(2 * Math.PI * f * t) + 0.28 * Math.sin(2 * Math.PI * f * 2 * t + 0.4)
      const toneR =
        Math.sin(2 * Math.PI * f * detune * t + 0.5) +
        0.28 * Math.sin(2 * Math.PI * f * 2 * detune * t)
      left += toneL * weight * (1 - pan * 0.45)
      right += toneR * weight * (0.55 + pan * 0.45)
    }

    // Gentle melody chime progression every 2 seconds
    const step = Math.floor(t / 2) % frequencies.length
    const stepLocalT = t % 2
    const chimeEnv = Math.exp(-stepLocalT * 2.2) * 0.12
    const chimeFreq = frequencies[step] * 2
    const chime = Math.sin(2 * Math.PI * chimeFreq * t) * chimeEnv

    const sampleL = Math.max(-0.95, Math.min(0.95, (left * shimmer + chime * 0.9) * envelope))
    const sampleR = Math.max(-0.95, Math.min(0.95, (right * shimmer + chime * 1.05) * envelope))

    view.setInt16(offset, Math.round(sampleL * 32767), true)
    view.setInt16(offset + 2, Math.round(sampleR * 32767), true)
    offset += 4
  }

  return {
    blob: new Blob([buffer], { type: 'audio/wav' }),
    sampleRate,
    channels,
  }
}

async function renderDemoCover(
  bp: DemoTrackBlueprint,
  variantIndex: number,
): Promise<{ coverBlob: Blob | null; coverDataUrl: string }> {
  const size = 600
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const [dark, mid, bright] = bp.palette

  const baseGrad = ctx.createLinearGradient(0, 0, size, size)
  baseGrad.addColorStop(0, dark)
  baseGrad.addColorStop(0.55, mid)
  baseGrad.addColorStop(1, dark)
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, size, size)

  // Luminous atmospheric orbs
  const orbs = [
    { x: 0.25 + variantIndex * 0.06, y: 0.28, r: 290, color: bright, alpha: 0.85 },
    { x: 0.78 - variantIndex * 0.05, y: 0.72, r: 260, color: mid, alpha: 0.9 },
    { x: 0.52, y: 0.5, r: 210, color: '#ffffff', alpha: 0.24 },
  ]
  for (const orb of orbs) {
    const g = ctx.createRadialGradient(
      orb.x * size,
      orb.y * size,
      10,
      orb.x * size,
      orb.y * size,
      orb.r,
    )
    g.addColorStop(0, orb.color)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.save()
    ctx.globalAlpha = orb.alpha
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
    ctx.restore()
  }

  // Optical glass refraction rings
  ctx.save()
  ctx.strokeStyle = 'rgba(255,255,255,0.34)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(size * 0.5, size * 0.45, 138, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255,255,255,0.14)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(size * 0.5, size * 0.45, 185, 0, Math.PI * 2)
  ctx.stroke()

  // Inner specular crescent highlight
  const ringGrad = ctx.createLinearGradient(size * 0.25, size * 0.2, size * 0.75, size * 0.7)
  ringGrad.addColorStop(0, 'rgba(255,255,255,0.58)')
  ringGrad.addColorStop(0.5, 'rgba(255,255,255,0.06)')
  ringGrad.addColorStop(1, 'rgba(255,255,255,0.28)')
  ctx.strokeStyle = ringGrad
  ctx.lineWidth = 10
  ctx.beginPath()
  ctx.arc(size * 0.5, size * 0.45, 92, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  // Crisp bottom editorial caption
  const scrim = ctx.createLinearGradient(0, size * 0.65, 0, size)
  scrim.addColorStop(0, 'rgba(0,0,0,0)')
  scrim.addColorStop(1, 'rgba(0,0,0,0.45)')
  ctx.fillStyle = scrim
  ctx.fillRect(0, size * 0.65, size, size * 0.35)

  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  ctx.font = '700 32px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(bp.title, size * 0.5, size * 0.84)

  ctx.fillStyle = 'rgba(255,255,255,0.72)'
  ctx.font = '500 20px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif'
  ctx.fillText(bp.artist.toUpperCase(), size * 0.5, size * 0.90)

  const coverDataUrl = canvas.toDataURL('image/jpeg', 0.9)
  const coverBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9),
  )

  return { coverBlob, coverDataUrl }
}

export async function createOfflineDemoTracks(existingIds: Set<string>): Promise<TrackRecord[]> {
  const created: TrackRecord[] = []
  const now = Date.now()

  for (let i = 0; i < DEMO_BLUEPRINTS.length; i++) {
    const bp = DEMO_BLUEPRINTS[i]
    if (existingIds.has(bp.id)) continue

    const { blob, sampleRate, channels } = encodeStereoWavBlob(
      bp.durationSec,
      bp.frequencies,
      bp.pulseHz,
    )
    const { coverBlob, coverDataUrl } = await renderDemoCover(bp, i)
    const blurVariants = await generatePreblurredVariants(bp.id, coverDataUrl)

    created.push({
      id: bp.id,
      title: bp.title,
      artist: bp.artist,
      album: bp.album,
      fileName: bp.fileName,
      mimeType: 'audio/wav',
      formatLabel: 'WAV · PCM',
      fileSize: blob.size,
      duration: bp.durationSec,
      sampleRate,
      channels,
      estimatedBitrateKbps: Math.round((blob.size * 8) / bp.durationSec / 1000),
      dateImported: now + i,
      audioBlob: blob,
      coverBlob,
      coverDataUrl,
      blurredCoverDataUrl: blurVariants?.blurredCoverDataUrl ?? null,
      ambientCoverDataUrl: blurVariants?.ambientCoverDataUrl ?? null,
      accentColor: bp.accentColor,
      isDemo: true,
    })
  }

  return created
}
