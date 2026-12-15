import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

function collectDistFiles(dir: string, rootDir: string): string[] {
  const results: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...collectDistFiles(fullPath, rootDir))
    } else if (entry.name !== 'sw.js') {
      const rel = '/' + path.relative(rootDir, fullPath).split(path.sep).join('/')
      results.push(rel)
    }
  }
  return results
}

function pwaOfflinePrecachePlugin(): Plugin {
  let outDir = 'dist'
  return {
    name: 'pwa-offline-precache',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      if (!fs.existsSync(outDir)) return
      const swPath = path.join(outDir, 'sw.js')
      if (!fs.existsSync(swPath)) return

      const files = Array.from(new Set(['/', ...collectDistFiles(outDir, outDir)])).sort()
      const hash = crypto.createHash('sha256').update(files.join('|')).digest('hex').slice(0, 12)
      const content = fs.readFileSync(swPath, 'utf8')
      const injected = content
        .replace('__CACHE_VERSION__', `glasswave-${hash}`)
        .replace(
          /const PRECACHE_ASSETS = .*$/m,
          `const PRECACHE_ASSETS = ${JSON.stringify(files)}`,
        )
      fs.writeFileSync(swPath, injected, 'utf8')
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), pwaOfflinePrecachePlugin()],
})
