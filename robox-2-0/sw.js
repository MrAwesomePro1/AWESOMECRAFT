const ROBOX_CACHE = 'robox-offline-v32-admin3';
const ROBOX_CORE_ASSETS = [
  './',
  './index.html',
  './styles.css?v=30',
  './update-27.css?v=27',
  './update-28.css?v=28',
  './update-29.css?v=29',
  './update-30.css?v=30',
  './update-31.css?v=31',
  './update-32.css?v=32',
  './config.js?v=32',
  './game.js?v=32-admin3',
  './version.json',
  './manifest.webmanifest',
  './assets/robox-main-screen.png',
  './robox-world-template.roboxworld',
  './steal-a-brainrot.roboxworld',
  '../robox-studio/model.js?v=29'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(ROBOX_CACHE).then(cache => cache.addAll(ROBOX_CORE_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('robox-offline-') && key !== ROBOX_CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  if (request.mode === 'navigate') {
    if (!url.pathname.startsWith(new URL('./',self.location.href).pathname)) return;
    event.respondWith(fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(ROBOX_CACHE).then(cache => cache.put('./index.html', copy));
      }
      return response;
    }).catch(() => caches.match('./index.html').then(response => response || caches.match('./'))));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(ROBOX_CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  }).catch(() => cached)));
});
