const CACHE='robox-studio-v33-bases';
const ASSETS=['./','./index.html','./studio.css?v=33-bases','./app.js?v=33-bases','./model.js?v=33-bases','./engine.js?v=33-bases','./team.js?v=33-bases','./team.css?v=33-bases','./vendor/three.module.min.js','./manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('robox-studio-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(new URL('./',self.location.href).pathname))return;
  if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).then(r=>r.ok?r:caches.match('./index.html')).catch(()=>caches.match('./index.html')));return;}
  event.respondWith(caches.open(CACHE).then(async cache=>{const hit=await cache.match(event.request);if(hit)return hit;const response=await fetch(event.request);if(response.ok)await cache.put(event.request,response.clone());return response;}));
});
