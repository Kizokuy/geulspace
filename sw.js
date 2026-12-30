const APP_VERSION = '0.49.0';
const CACHE_NAME = `geulspace-${APP_VERSION}`;
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './dict-db.js',
  './wongoji.js',
  './ai-service.js',
  './generator.js',
  './srs.js',
  './auth-sync.js',
  './data/tasks.js',
  './data/templates.js',
  './data/grammar.js',
  './data/reading.js',
  './data/hanja_preview.js',
  './data/hanja_ext.js',
  './data/quotes.js',
  './data/changelog.js',
  './data/HANJA_LICENSE.txt',
  './icon.svg',
  './favicon-32.png',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './manifest.webmanifest'
];

// Do NOT call skipWaiting() unconditionally here — wait for explicit SKIP_WAITING
// or natural cold restart so the "Update available" banner is always honest and accurate.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (event.data && event.data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: APP_VERSION });
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first so fresh deploys arrive immediately on online restart
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
