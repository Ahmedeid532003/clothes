/* Kipu ERP — minimal service worker for PWA installability */
const CACHE = 'kipu-erp-v7';

const PRECACHE = [
  '/manifest.webmanifest',
  '/favicon-32.png',
  '/kipu-mark.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
];

function shouldBypassCache(url) {
  try {
    const u = new URL(url);
    if (u.origin !== self.location.origin) return true;
    const path = u.pathname;
    // Always network for app shell + canvas entry HTML (avoid stale Studio UI)
    if (path === '/' || path === '/index.html') return true;
    if (path.startsWith('/canvas/')) return true;
    if (path === '/sw.js' || path === '/manifest.webmanifest') return true;
    if (path.startsWith('/api/')) return true;
    // Never cache SPA HTML for API-looking paths (poisoned empty lists).
    if (
      path.startsWith('/hr/') ||
      path.startsWith('/auth/') ||
      path.startsWith('/organization/')
    ) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE);
        // Precache individually so one miss does not fail SW install (blocks PWA).
        await Promise.all(
          PRECACHE.map((url) =>
            cache.add(url).catch((err) => {
              console.warn('[kipu-sw] precache miss', url, err);
            }),
          ),
        );
      } catch (err) {
        console.warn('[kipu-sw] install cache open failed', err);
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  // Never intercept navigations — Cloudflare SPA / network owns HTML routing.
  if (request.mode === 'navigate') return;

  // Do not intercept bypass URLs — wrapping fetch() caused SW fetch failures
  // that broke /canvas/* iframes when the network request aborted or failed.
  if (shouldBypassCache(request.url)) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (request.url.startsWith(self.location.origin) && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request)),
  );
});
