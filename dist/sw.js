const CACHE_NAME = 'glasswave-79171fe1af2b'
const PRECACHE_ASSETS = ["/","/assets/index-BYHezWK8.js","/assets/index-DD256-Gm.css","/assets/web-BgfXaUZx.js","/assets/web-Bw57RKvk.js","/assets/web-Ly78rUAM.js","/icons/apple-touch-icon.png","/icons/icon-192.png","/icons/icon-512.png","/icons/themes/AuroraMint.png","/icons/themes/ChampagneGold.png","/icons/themes/CreamCaramel.png","/icons/themes/CrimsonVelvet.png","/icons/themes/CyberViolet.png","/icons/themes/LiquidSky.png","/icons/themes/NebulaOrange.png","/icons/themes/NoirCarbon.png","/icons/themes/ObsidianGlass.png","/icons/themes/OceanPrism.png","/icons/themes/RoseQuartz.png","/icons/themes/SilverFrost.png","/icons/themes/SolarSunset.png","/icons/themes/default.png","/index.html","/manifest.json"]
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/apple-touch-icon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/themes/default.png',
  '/icons/themes/ObsidianGlass.png',
  '/icons/themes/LiquidSky.png',
  '/icons/themes/SolarSunset.png',
  '/icons/themes/CrimsonVelvet.png',
  '/icons/themes/ChampagneGold.png',
  '/icons/themes/AuroraMint.png',
  '/icons/themes/CyberViolet.png',
  '/icons/themes/RoseQuartz.png',
  '/icons/themes/SilverFrost.png',
  '/icons/themes/NebulaOrange.png',
  '/icons/themes/NoirCarbon.png',
  '/icons/themes/OceanPrism.png',
  '/icons/themes/CreamCaramel.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((staleKey) => caches.delete(staleKey)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      Promise.race([
        fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy))
          }
          return response
        }),
        new Promise((resolve, reject) => {
          setTimeout(() => reject(new Error('timeout')), 1500)
        }),
      ]).catch(() => caches.match('/index.html')),
    )
    return
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached
      return fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => caches.match('/index.html'))
    }),
  )
})
