/* Romance Cards service worker: offline cache + push notifications.
   Bump CACHE_VERSION on every deploy so clients pick up the new files. */
const CACHE_VERSION = 'rc-v1';
const FILES = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'config.js',
  'words.json',
  'pronunciation.js',
  'manifest.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Worker API calls go straight to the network
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('index.html', { ignoreSearch: true }).then((r) => r || fetch(req))
    );
    return;
  }
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req))
  );
});

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { title: 'Romance Cards', body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'Romance Cards';
  const options = {
    body: data.body || '',
    tag: data.replace === false ? 'rc-' + (data.id || Date.now()) : 'rc-word',
    renotify: true,
    data: { id: data.id || null },
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png'
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const id = event.notification.data && event.notification.data.id;
  const target = new URL(id ? './#review/' + encodeURIComponent(id) : './', self.registration.scope).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(self.registration.scope)) {
        await c.focus();
        if (id) c.postMessage({ type: 'open', id });
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
