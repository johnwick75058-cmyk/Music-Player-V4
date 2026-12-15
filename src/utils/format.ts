export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const totalSec = Math.floor(seconds)
  const hrs = Math.floor(totalSec / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  const secs = totalSec % 60
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export function formatFileSizeMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.00 MB'
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function formatSampleRate(sampleRate: number | null): string {
  if (!sampleRate) return 'Unknown'
  return `${sampleRate.toLocaleString()} Hz`
}

export function formatChannels(channels: number | null): string {
  if (!channels) return 'Unknown'
  if (channels === 1) return '1 ch (Mono)'
  if (channels === 2) return '2 ch (Stereo)'
  return `${channels} ch`
}

export function formatDateShort(epochMs: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(epochMs))
  } catch {
    return new Date(epochMs).toLocaleString()
  }
}

export function hashAccentColor(seed: string): string {
  const palette = [
    '#38bdf8',
    '#818cf8',
    '#c084fc',
    '#f472b6',
    '#fb7185',
    '#f59e0b',
    '#34d399',
    '#2dd4bf',
  ]
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0
  }
  return palette[Math.abs(hash) % palette.length]
}

export function hexToRgbTriplet(hex: string): string {
  const clean = hex.replace('#', '').trim()
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `${r}, ${g}, ${b}`
    }
  } else if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `${r}, ${g}, ${b}`
    }
  }
  return '125, 211, 252'
}
