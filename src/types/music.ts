export type AppTab = 'player' | 'files' | 'timer' | 'settings' | 'search'

export type PhysicsPreset = 'silky' | 'snappy' | 'bouncy' | 'custom'

export type InterfaceMode =
  | 'standard'
  | 'super-glass'
  | 'full-bleed'
  | 'coverflow-deck'
  | 'nebula-orb'
  | 'turntable-pro'
  | 'rotary-text'
  | 'performance'
  | 'vinyl'
  | 'noir'

export type CarouselGestureMode = 'swipe' | 'scroll' | 'both'

export interface TrackRecord {
  id: string
  title: string
  artist: string
  album: string
  fileName: string
  mimeType: string
  formatLabel: string
  fileSize: number
  duration: number
  sampleRate: number | null
  channels: number | null
  estimatedBitrateKbps: number | null
  dateImported: number
  audioBlob: Blob
  coverBlob: Blob | null
  coverDataUrl: string | null
  blurredCoverDataUrl?: string | null
  ambientCoverDataUrl?: string | null
  accentColor: string
  isDemo?: boolean
}

export type SleepTimerMode = 'duration' | 'end-of-track'

export type SleepTimerTheme =
  | 'liquid-ring'
  | 'solar-eclipse'
  | 'flip-clock'
  | 'chrono-orbit'
  | 'aurora-mist'

export interface SleepTimerState {
  active: boolean
  paused: boolean
  mode: SleepTimerMode
  totalSeconds: number
  remainingSeconds: number
  gentleFadeOut: boolean
  fadeOutSeconds: number
}

export type HapticStrength = 'light' | 'medium' | 'heavy'

export interface GlassSettings {
  interfaceMode: InterfaceMode
  carouselGesture: CarouselGestureMode
  oledPureBlack: boolean
  showCoverGlow: boolean
  showMiniWaveform: boolean
  compactPlayer: boolean
  // Haptics controls
  hapticsEnabled: boolean
  hapticTrackSwitch: boolean
  hapticButtons: boolean
  hapticForceStrength: HapticStrength
  // Liquid Glass controls
  glassBlur: number
  glassTint: number
  glassBorderOpacity: number
  cornerFeather: number
  glassSaturation: number
  glassBrightness: number
  glassInnerGlow: number
  livingReflectionsEnabled: boolean
  livingReflectionsIntensity: number
  ambientGlowBlur: number
  ambientGlowBrightness: number
  // Animation controls
  rackFocusSideBlur: number
  sideCoverScale: number
  snapDurationMs: number
  coverTiltDeg: number
  pausedCoverScale: number
  pressBounceScale: number
  ambientDriftSeconds: number
  physicsPreset: PhysicsPreset
  springStiffness: number
  springDamping: number
  bgCrossfadeMs: number
  elasticPillStretch: boolean
  nowPlayingFloat: boolean
}
