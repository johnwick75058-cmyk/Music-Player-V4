import type { GlassSettings, PhysicsPreset } from '../types/music.ts'

const SETTINGS_STORAGE_KEY = 'glasswave.settings.v5'

export const PHYSICS_PRESETS: Record<
  Exclude<PhysicsPreset, 'custom'>,
  { label: string; stiffness: number; damping: number }
> = {
  silky: { label: 'Silky', stiffness: 220, damping: 28 },
  snappy: { label: 'Snappy', stiffness: 420, damping: 34 },
  bouncy: { label: 'Bouncy', stiffness: 340, damping: 17 },
}

export const DEFAULT_GLASS_SETTINGS: GlassSettings = {
  interfaceMode: 'standard',
  carouselGesture: 'swipe',
  oledPureBlack: false,
  showCoverGlow: true,
  showMiniWaveform: true,
  compactPlayer: false,
  hapticsEnabled: true,
  hapticTrackSwitch: true,
  hapticButtons: true,
  hapticForceStrength: 'heavy',
  glassBlur: 36,
  glassTint: 9,
  glassBorderOpacity: 3,
  cornerFeather: 72,
  glassSaturation: 185,
  glassBrightness: 102,
  glassInnerGlow: 6,
  livingReflectionsEnabled: true,
  livingReflectionsIntensity: 85,
  ambientGlowBlur: 65,
  ambientGlowBrightness: 85,
  rackFocusSideBlur: 14,
  sideCoverScale: 0.86,
  snapDurationMs: 420,
  coverTiltDeg: 6,
  pausedCoverScale: 0.88,
  pressBounceScale: 0.93,
  ambientDriftSeconds: 18,
  physicsPreset: 'silky',
  springStiffness: 220,
  springDamping: 28,
  bgCrossfadeMs: 650,
  elasticPillStretch: true,
  nowPlayingFloat: true,
}

export function loadSettings(): GlassSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_GLASS_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<GlassSettings>
    return {
      ...DEFAULT_GLASS_SETTINGS,
      ...parsed,
    }
  } catch {
    return { ...DEFAULT_GLASS_SETTINGS }
  }
}

export function saveSettings(settings: GlassSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage quota errors in private mode
  }
}

export function applySettingsToCssVars(settings: GlassSettings): void {
  const docEl = document.documentElement
  const root = docEl.style

  docEl.setAttribute('data-interface-mode', settings.interfaceMode)
  docEl.setAttribute('data-oled-black', settings.oledPureBlack ? 'true' : 'false')

  root.setProperty('--glass-blur', `${settings.glassBlur}px`)
  root.setProperty('--glass-tint', (settings.glassTint / 100).toFixed(3))
  root.setProperty('--glass-border-alpha', (settings.glassBorderOpacity / 100).toFixed(3))
  const feather = Math.max(0, Math.min(100, settings.cornerFeather))
  root.setProperty('--feather-core', `${Math.round(100 - feather * 0.34)}%`)
  root.setProperty('--feather-mid', `${Math.round(100 - feather * 0.14)}%`)
  root.setProperty('--feather-edge-alpha', feather > 4 ? '0.06' : '1')
  root.setProperty('--glass-saturate', `${settings.glassSaturation}%`)
  root.setProperty('--glass-brightness', (settings.glassBrightness / 100).toFixed(2))
  root.setProperty('--glass-inner-glow', (settings.glassInnerGlow / 100).toFixed(3))
  root.setProperty('--press-scale', settings.pressBounceScale.toFixed(2))
  root.setProperty('--ambient-drift-a', `${Math.max(8, settings.ambientDriftSeconds - 2)}s`)
  root.setProperty('--ambient-drift-b', `${settings.ambientDriftSeconds + 1}s`)
  root.setProperty('--ambient-drift-c', `${settings.ambientDriftSeconds + 4}s`)

  const reflectionScalar =
    settings.interfaceMode === 'performance' ||
    settings.interfaceMode === 'rotary-text' ||
    settings.interfaceMode === 'full-bleed' ||
    !settings.livingReflectionsEnabled
      ? 0
      : settings.interfaceMode === 'super-glass'
        ? Math.min(1.25, (settings.livingReflectionsIntensity / 100) * 1.25)
        : settings.livingReflectionsIntensity / 100
  root.setProperty('--glass-reflection', reflectionScalar.toFixed(3))
  root.setProperty('--ambient-blur', `${settings.ambientGlowBlur}px`)
  root.setProperty('--ambient-brightness', (settings.ambientGlowBrightness / 100).toFixed(3))
  root.setProperty('--bg-crossfade-ms', `${settings.bgCrossfadeMs}ms`)
}

export function getSpringTransition(settings: GlassSettings) {
  const preset =
    settings.physicsPreset === 'custom'
      ? { stiffness: settings.springStiffness, damping: settings.springDamping }
      : PHYSICS_PRESETS[settings.physicsPreset]

  return {
    type: 'spring' as const,
    stiffness: preset.stiffness,
    damping: preset.damping,
    mass: 0.9,
  }
}
