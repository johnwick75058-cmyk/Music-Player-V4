import { Capacitor } from '@capacitor/core'
import { AppIcon } from '@capawesome/capacitor-app-icon'

export interface AppIconOption {
  id: string
  label: string
  subtitle: string
  previewUrl: string
  accentHex: string
}

export const APP_ICON_CATALOG: AppIconOption[] = [
  {
    id: 'default',
    label: 'Porcelain',
    subtitle: 'Classic Default',
    previewUrl: '/icons/themes/default.png',
    accentHex: '#ffffff',
  },
  {
    id: 'ObsidianGlass',
    label: 'Obsidian',
    subtitle: 'Midnight Dark',
    previewUrl: '/icons/themes/ObsidianGlass.png',
    accentHex: '#94a3b8',
  },
  {
    id: 'LiquidSky',
    label: 'Liquid Sky',
    subtitle: 'Crystal Cobalt',
    previewUrl: '/icons/themes/LiquidSky.png',
    accentHex: '#38bdf8',
  },
  {
    id: 'SolarSunset',
    label: 'Solar Flame',
    subtitle: 'Sunset Gradient',
    previewUrl: '/icons/themes/SolarSunset.png',
    accentHex: '#fb923c',
  },
  {
    id: 'CrimsonVelvet',
    label: 'Crimson',
    subtitle: 'Deep Ruby',
    previewUrl: '/icons/themes/CrimsonVelvet.png',
    accentHex: '#f43f5e',
  },
  {
    id: 'ChampagneGold',
    label: 'Titanium Gold',
    subtitle: 'Carbon & Gold',
    previewUrl: '/icons/themes/ChampagneGold.png',
    accentHex: '#facc15',
  },
  {
    id: 'AuroraMint',
    label: 'Aurora Mint',
    subtitle: 'Emerald Teal',
    previewUrl: '/icons/themes/AuroraMint.png',
    accentHex: '#34d399',
  },
  {
    id: 'CyberViolet',
    label: 'Twilight',
    subtitle: 'Electric Violet',
    previewUrl: '/icons/themes/CyberViolet.png',
    accentHex: '#c084fc',
  },
  {
    id: 'RoseQuartz',
    label: 'Rose Quartz',
    subtitle: 'Blush Pearl',
    previewUrl: '/icons/themes/RoseQuartz.png',
    accentHex: '#f472b6',
  },
  {
    id: 'SilverFrost',
    label: 'Silver Frost',
    subtitle: 'Brushed Alloy',
    previewUrl: '/icons/themes/SilverFrost.png',
    accentHex: '#cbd5e1',
  },
  {
    id: 'NebulaOrange',
    label: 'Nebula',
    subtitle: 'Starboy Heat',
    previewUrl: '/icons/themes/NebulaOrange.png',
    accentHex: '#ff6b2c',
  },
  {
    id: 'NoirCarbon',
    label: 'Stealth Noir',
    subtitle: 'Matte Black',
    previewUrl: '/icons/themes/NoirCarbon.png',
    accentHex: '#71717a',
  },
  {
    id: 'OceanPrism',
    label: 'Ocean Prism',
    subtitle: 'Deep Indigo',
    previewUrl: '/icons/themes/OceanPrism.png',
    accentHex: '#0ea5e9',
  },
  {
    id: 'CreamCaramel',
    label: 'Caramel',
    subtitle: 'Warm Cream',
    previewUrl: '/icons/themes/CreamCaramel.png',
    accentHex: '#fbbf24',
  },
]

const APP_ICON_STORAGE_KEY = 'glasswave.appIcon.v1'
const listeners = new Set<(iconId: string) => void>()
let activeManifestBlobUrl: string | null = null

export function getAppIconOption(iconId: string): AppIconOption {
  return APP_ICON_CATALOG.find((item) => item.id === iconId) ?? APP_ICON_CATALOG[0]
}

export function loadSelectedAppIconId(): string {
  try {
    const saved = localStorage.getItem(APP_ICON_STORAGE_KEY)
    if (saved && APP_ICON_CATALOG.some((item) => item.id === saved)) {
      return saved
    }
  } catch {
    // Ignore storage read errors
  }
  return 'default'
}

export function subscribeSelectedAppIcon(listener: (iconId: string) => void): () => void {
  listeners.add(listener)
  listener(loadSelectedAppIconId())
  return () => {
    listeners.delete(listener)
  }
}

function applyBrowserIconLinks(option: AppIconOption): void {
  if (typeof document === 'undefined') return
  const href = option.previewUrl

  document.querySelectorAll<HTMLLinkElement>('link[rel="apple-touch-icon"]').forEach((link) => {
    link.href = href
  })
  document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]').forEach((link) => {
    link.href = href
  })

  // Update dynamic web manifest icon so Add-to-Home-Screen uses the currently chosen icon
  try {
    const absoluteIcon = new URL(href, window.location.origin).href
    const manifestObj = {
      name: 'Music',
      short_name: 'Music',
      description: '100% offline iPhone player with Apple Liquid Glass.',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#05070d',
      theme_color: '#05070d',
      icons: [
        {
          src: absoluteIcon,
          sizes: '180x180',
          type: 'image/png',
          purpose: 'any maskable',
        },
        {
          src: absoluteIcon,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any maskable',
        },
      ],
    }
    const blob = new Blob([JSON.stringify(manifestObj)], { type: 'application/manifest+json' })
    const nextBlobUrl = URL.createObjectURL(blob)
    const manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
    if (manifestLink) {
      manifestLink.href = nextBlobUrl
    }
    if (activeManifestBlobUrl) {
      URL.revokeObjectURL(activeManifestBlobUrl)
    }
    activeManifestBlobUrl = nextBlobUrl
  } catch {
    // Ignore manifest blob updates in restricted contexts
  }
}

export function initAppIconOnStartup(): void {
  const initialId = loadSelectedAppIconId()
  applyBrowserIconLinks(getAppIconOption(initialId))

  if (Capacitor.isNativePlatform()) {
    void AppIcon.getCurrentIcon()
      .then(({ icon }) => {
        const resolved = icon ?? 'default'
        if (APP_ICON_CATALOG.some((item) => item.id === resolved)) {
          try {
            localStorage.setItem(APP_ICON_STORAGE_KEY, resolved)
          } catch {
            // Ignore storage write error
          }
          for (const fn of listeners) fn(resolved)
        }
      })
      .catch(() => {
        // Ignore if native icon API unavailable
      })
  }
}

export interface IconSwitchOutcome {
  status: 'native' | 'native-needs-xcode' | 'pwa'
  message: string
}

export async function selectAppIcon(iconId: string): Promise<IconSwitchOutcome> {
  const option = getAppIconOption(iconId)
  try {
    localStorage.setItem(APP_ICON_STORAGE_KEY, option.id)
  } catch {
    // Ignore storage error
  }
  applyBrowserIconLinks(option)
  for (const fn of listeners) fn(option.id)

  if (Capacitor.isNativePlatform()) {
    try {
      const { isAvailable } = await AppIcon.isAvailable()
      if (!isAvailable) {
        return {
          status: 'native-needs-xcode',
          message: 'Alternate icons are disabled on this device.',
        }
      }
      if (option.id === 'default') {
        await AppIcon.resetIcon()
        return {
          status: 'native',
          message: `Restored "${option.label}" on your iPhone Home Screen.`,
        }
      }
      await AppIcon.setIcon({ icon: option.id })
      return {
        status: 'native',
        message: `iPhone Home Screen icon changed to "${option.label}".`,
      }
    } catch {
      return {
        status: 'native-needs-xcode',
        message: `Selected "${option.label}" in-app. Build with scripts/setup-ios-alternate-icons.mjs for Xcode icon sets.`,
      }
    }
  }

  return {
    status: 'pwa',
    message: `Updated to "${option.label}". Re-pin via Safari Share → Add to Home Screen if installing PWA.`,
  }
}
