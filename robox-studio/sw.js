const CACHE='robox-studio-v29-blockverse';
const ASSETS=['./','./index.html','./studio.css?v=29-blockverse','./app.js?v=29-blockverse','./model.js?v=29-blockverse','./engine.js?v=29-blockverse','./team.js?v=29-blockverse','./team.css?v=29-blockverse','./vendor/three.module.min.js','./manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('robox-studio-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(new URL('./',self.location.href).pathname))return;
  if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).then(r=>r.ok?r:caches.match('./index.html')).catch(()=>caches.match('./index.html')));return;}
  event.respondWith(caches.open(CACHE).then(async cache=>{const hit=await cache.match(event.request);if(hit)return hit;const response=await fetch(event.request);if(response.ok)await cache.put(event.request,response.clone());return response;}));
});
