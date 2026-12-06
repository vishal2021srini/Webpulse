
const CACHE_NAME = 'webpulse-cache-v2'

// Files to cache during installation
const APP_SHELL = [
  '/',
]

// Install service worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(APP_SHELL)

      // Pre-cache production JavaScript and CSS
      const response = await fetch('/')

      if (!response.ok) {
        throw new Error('Unable to load application shell')
      }

      const html = await response.text()

      const assetUrls = [
        ...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g),
      ].map((match) => match[1])

      await cache.addAll(assetUrls)
    })
  )

  self.skipWaiting()
})

// Activate service worker
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(async (cacheNames) => {
      await Promise.all(
        cacheNames
          .filter((name) => name.startsWith('webpulse-cache-') && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )

      await self.clients.claim()
    })
  )
})

// Handle application requests
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)

  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/')
  ) {
    return
  }

  // Navigation: network first, cached shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        return (await caches.match('/')) || Response.error()
      })
    )

    return
  }

  // Static assets: cache first
  event.respondWith(
    caches.match(request).then(async (cachedResponse) => {
      if (cachedResponse) return cachedResponse

      const response = await fetch(request)

      if (response.ok) {
        const cache = await caches.open(CACHE_NAME)
        await cache.put(request, response.clone())
      }

      return response
    })
  )
})
