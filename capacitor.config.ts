import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.liquidglass.music',
  appName: 'Music',
  webDir: 'dist',
  backgroundColor: '#05070d',
  ios: {
    contentInset: 'never',
    scrollEnabled: false,
  },
}

export default config
