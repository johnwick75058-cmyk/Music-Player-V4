import { Capacitor, type PluginListenerHandle } from '@capacitor/core'
import {
  NativeNavigation,
  type NativeNavigationTab,
  type NativeNavigationTabbarOptions,
} from '@capgo/capacitor-native-navigation'
import type { AppTab } from '../types/music.ts'

const VALID_TABS = new Set<AppTab>(['player', 'files', 'timer', 'settings', 'search'])

export function isNativeCapacitorApp(): boolean {
  return Capacitor.isNativePlatform()
}

export function isValidAppTab(id: string): id is AppTab {
  return VALID_TABS.has(id as AppTab)
}

function buildNativeTabs(timerBadge?: string | null): NativeNavigationTab[] {
  return [
    {
      id: 'player',
      title: 'Player',
      icon: { ios: { sfSymbol: 'music.note' } },
      selectedIcon: { ios: { sfSymbol: 'music.note' } },
    },
    {
      id: 'files',
      title: 'Files',
      icon: { ios: { sfSymbol: 'folder' } },
      selectedIcon: { ios: { sfSymbol: 'folder.fill' } },
    },
    {
      id: 'timer',
      title: 'Timer',
      icon: { ios: { sfSymbol: 'timer' } },
      selectedIcon: { ios: { sfSymbol: 'timer' } },
      ...(timerBadge ? { badge: timerBadge } : {}),
    },
    {
      id: 'settings',
      title: 'Settings',
      icon: { ios: { sfSymbol: 'gearshape' } },
      selectedIcon: { ios: { sfSymbol: 'gearshape.fill' } },
    },
    {
      id: 'search',
      title: 'Search',
      role: 'search',
      icon: { ios: { sfSymbol: 'magnifyingglass' } },
    },
  ]
}

function buildTabbarOptions(
  selectedTab: AppTab,
  timerBadge?: string | null,
  hidden = false,
): NativeNavigationTabbarOptions {
  return {
    selectedId: selectedTab,
    hidden,
    animated: true,
    labels: true,
    labelVisibilityMode: 'labeled',
    icons: true,
    haptics: true,
    style: {
      shape: 'floating',
      alignment: 'center',
      placement: 'bottom',
    },
    tabs: buildNativeTabs(timerBadge),
  }
}

export async function initNativeTabbar(
  initialTab: AppTab,
  onTabSelect: (tab: AppTab) => void,
): Promise<() => void> {
  if (!isNativeCapacitorApp()) {
    return () => {}
  }

  let disposed = false
  let listenerHandle: PluginListenerHandle | null = null

  try {
    await NativeNavigation.configure({
      contentInsetMode: 'css',
    })

    if (disposed) return () => {}

    listenerHandle = await NativeNavigation.addListener('tabSelect', ({ id }) => {
      if (isValidAppTab(id)) {
        onTabSelect(id)
      }
    })

    if (disposed) {
      await listenerHandle.remove()
      return () => {}
    }

    await NativeNavigation.setTabbar(buildTabbarOptions(initialTab, null, false))
  } catch {
    // Fail gracefully if native bridge is unavailable
  }

  return () => {
    disposed = true
    if (listenerHandle) {
      void listenerHandle.remove()
      listenerHandle = null
    }
  }
}

export async function syncNativeTabbarState(
  selectedTab: AppTab,
  timerBadge: string | null,
  hidden: boolean,
): Promise<void> {
  if (!isNativeCapacitorApp()) return
  try {
    await NativeNavigation.setTabbar(buildTabbarOptions(selectedTab, timerBadge, hidden))
  } catch {
    // Ignore transient bridge errors
  }
}
