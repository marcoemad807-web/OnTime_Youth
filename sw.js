const CACHE_NAME = 'ontime-youth-v2'
const APP_SHELL = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './api.js',
  './memories.js',
  './camera.js',
  './photo.js',
  './art.js',
  './manifest.webmanifest',
  './assets/jsQR.js',
  './assets/cairo.ttf',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png'
]

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  // Never cache cross-origin API calls, SignalR, or dynamic backend endpoints.
  if (url.origin !== self.location.origin) return

  // Network-first so pushed updates arrive immediately, falling back to cache when offline.
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && res.type === 'basic') {
          const clone = res.clone()
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone)).catch(() => {})
        }
        return res
      })
      .catch(async () => {
        const cached = await caches.match(req)
        if (cached) return cached
        if (req.mode === 'navigate') return caches.match('./index.html')
        return Response.error()
      })
  )
})
