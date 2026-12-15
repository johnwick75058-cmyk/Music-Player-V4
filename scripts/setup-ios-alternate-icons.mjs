/**
 * Optional macOS/CI helper to copy all 14 alternate 1024x1024 icon sets from
 * assets/alternate-icons/*.png into ios/App/App/Assets.xcassets after `npx cap add ios`.
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const SRC_DIR = path.join(ROOT, 'assets', 'alternate-icons')
const XCASSETS = path.join(ROOT, 'ios', 'App', 'App', 'Assets.xcassets')
const PBXPROJ = path.join(ROOT, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj')

if (!fs.existsSync(XCASSETS)) {
  console.log('[setup-ios-alternate-icons] ios/App/App/Assets.xcassets not found; run `npx cap add ios` on macOS first.')
  process.exit(0)
}

const files = fs.readdirSync(SRC_DIR).filter((f) => f.endsWith('.png'))
const alternateNames = []

for (const file of files) {
  const id = path.basename(file, '.png')
  const srcFile = path.join(SRC_DIR, file)
  if (id === 'default') {
    const primaryDir = path.join(XCASSETS, 'AppIcon.appiconset')
    fs.mkdirSync(primaryDir, { recursive: true })
    fs.copyFileSync(srcFile, path.join(primaryDir, 'AppIcon-512@2x.png'))
    fs.writeFileSync(
      path.join(primaryDir, 'Contents.json'),
      JSON.stringify(
        {
          images: [
            {
              filename: 'AppIcon-512@2x.png',
              idiom: 'universal',
              platform: 'ios',
              size: '1024x1024',
            },
          ],
          info: { author: 'xcode', version: 1 },
        },
        null,
        2,
      ),
    )
    continue
  }

  alternateNames.push(id)
  const altDir = path.join(XCASSETS, `${id}.appiconset`)
  fs.mkdirSync(altDir, { recursive: true })
  fs.copyFileSync(srcFile, path.join(altDir, `${id}-1024.png`))
  fs.writeFileSync(
    path.join(altDir, 'Contents.json'),
    JSON.stringify(
      {
        images: [
          {
            filename: `${id}-1024.png`,
            idiom: 'universal',
            platform: 'ios',
            size: '1024x1024',
          },
        ],
        info: { author: 'xcode', version: 1 },
      },
      null,
      2,
    ),
  )
}

if (fs.existsSync(PBXPROJ) && alternateNames.length > 0) {
  let proj = fs.readFileSync(PBXPROJ, 'utf8')
  const namesValue = alternateNames.join(' ')
  if (!proj.includes('ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES')) {
    proj = proj.replaceAll(
      'ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;',
      `ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;\n\t\t\t\tASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = "${namesValue}";\n\t\t\t\tASSETCATALOG_COMPILER_INCLUDE_ALL_APPICON_ASSETS = YES;`,
    )
    fs.writeFileSync(PBXPROJ, proj)
  }
}

console.log(`[setup-ios-alternate-icons] Configured default AppIcon + ${alternateNames.length} alternate iOS icons.`)
