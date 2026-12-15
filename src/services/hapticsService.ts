import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import type { GlassSettings, HapticStrength } from '../types/music.ts'

interface HapticRuntimeConfig {
  enabled: boolean
  trackSwitch: boolean
  buttons: boolean
  forceStrength: HapticStrength
}

let runtimeConfig: HapticRuntimeConfig = {
  enabled: true,
  trackSwitch: true,
  buttons: true,
  forceStrength: 'heavy',
}

export function syncHapticConfig(settings: GlassSettings): void {
  runtimeConfig = {
    enabled: settings.hapticsEnabled,
    trackSwitch: settings.hapticTrackSwitch,
    buttons: settings.hapticButtons,
    forceStrength: settings.hapticForceStrength,
  }
}

function mapImpactStyle(strength: HapticStrength): ImpactStyle {
  if (strength === 'light') return ImpactStyle.Light
  if (strength === 'medium') return ImpactStyle.Medium
  return ImpactStyle.Heavy
}

function runNativeOrWebImpact(style: ImpactStyle, webMs: number): void {
  if (Capacitor.isNativePlatform()) {
    void Haptics.impact({ style }).catch(() => {
      // Ignore haptics errors on unsupported devices
    })
    return
  }
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(webMs)
    }
  } catch {
    // Ignore vibrate restrictions
  }
}

export function triggerButtonHaptic(): void {
  if (!runtimeConfig.enabled || !runtimeConfig.buttons) return
  runNativeOrWebImpact(ImpactStyle.Light, 8)
}

export function triggerTrackSwitchHaptic(): void {
  if (!runtimeConfig.enabled || !runtimeConfig.trackSwitch) return
  runNativeOrWebImpact(ImpactStyle.Medium, 15)
}

export function triggerSelectionTickHaptic(): void {
  if (!runtimeConfig.enabled) return
  if (Capacitor.isNativePlatform()) {
    void Haptics.selectionChanged().catch(() => {
      // Ignore selection haptic error
    })
    return
  }
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(4)
    }
  } catch {
    // Ignore
  }
}

export function triggerForcePopHaptic(): void {
  if (!runtimeConfig.enabled) return
  const style = mapImpactStyle(runtimeConfig.forceStrength)
  const webMs =
    runtimeConfig.forceStrength === 'light'
      ? 12
      : runtimeConfig.forceStrength === 'medium'
        ? 18
        : 26
  runNativeOrWebImpact(style, webMs)
}

export function triggerTestHaptic(kind: 'tap' | 'track' | 'force'): void {
  if (!runtimeConfig.enabled) return
  if (kind === 'tap') {
    runNativeOrWebImpact(ImpactStyle.Light, 8)
  } else if (kind === 'track') {
    runNativeOrWebImpact(ImpactStyle.Medium, 15)
  } else {
    runNativeOrWebImpact(mapImpactStyle(runtimeConfig.forceStrength), 26)
  }
}
