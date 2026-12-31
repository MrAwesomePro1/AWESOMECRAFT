const ROBOX_CACHE = (self.BV_SHARED_BASE?'blockverse-clean-':'robox-offline-')+'v33-recovery-wallet';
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
  './config.js?v=33-shops',
  './blockverse.css?v=33-follows',
  './creator-rules.html',
  './admin-accounts.js?v=33-recovery-wallet',
  './game.js?v=33-recovery-wallet',
  './club.js?v=1',
  './device-pair.js?v=1',
  './social.js?v=33-recovery-wallet',
  './community.js?v=33-recovery-wallet',
  './version.json',
  './manifest.webmanifest',
  './assets/robox-main-screen.png',
  './assets/blockverse-admin-badge.png',
  './robox-world-template.roboxworld',
  './steal-a-brainrot.roboxworld',
  '../robox-studio/model.js?v=33-shops'
].map(path=>self.BV_SHARED_BASE && path.startsWith('./') && !['./','./index.html','./manifest.webmanifest','./creator-rules.html'].includes(path)?self.BV_SHARED_BASE+path.slice(2):path);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(ROBOX_CACHE).then(cache => cache.addAll(ROBOX_CORE_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(self.BV_SHARED_BASE?'blockverse-clean-':'robox-offline-') && key !== ROBOX_CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  if (request.mode === 'navigate') {
    const basePath = new URL('./', self.location.href).pathname;
    if (!url.pathname.startsWith(basePath)) return;
    const home = url.pathname === basePath || url.pathname === basePath + 'index.html';
    const offlineKey = home ? './index.html' : url.pathname;
    event.respondWith(fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(ROBOX_CACHE).then(cache => cache.put(offlineKey, copy));
      }
      return response;
    }).catch(() => caches.match(offlineKey).then(response => response || caches.match('./index.html')).then(response => response || caches.match('./'))));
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
