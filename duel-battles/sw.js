const NAME='blockverse-duel-battles-2',ASSETS=['./','./index.html','./arena.js','./view.js','./duel.js?v=2','./duel.css?v=2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('blockverse-duel-battles-')&&k!==NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const req=e.request,u=new URL(req.url);if(req.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
 if(req.mode==='navigate')e.respondWith(fetch(req).catch(()=>caches.open(NAME).then(c=>c.match('./index.html'))));else e.respondWith(caches.open(NAME).then(async c=>(await c.match(req))||fetch(req)))});
