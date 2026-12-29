// Offline copy: always the newest page when there's a connection, the last one loaded when there isn't.
// Never touches sync calls. Not an installable app (App Conventions §8): no manifest.
const C='cfo-1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(async c=>{await c.add('/jspdf-2.5.1.min.js');const r=await fetch('/');if(r.ok&&!r.redirected)await c.put('/',r)}).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('cfo-')&&k!==C)await caches.delete(k);await clients.claim()})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  const page=e.request.mode==='navigate'&&u.origin===location.origin&&u.pathname==='/',font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)||u.pathname==='/jspdf-2.5.1.min.js';
  if(!page&&!font)return;
  e.respondWith((async()=>{const c=await caches.open(C),key=page?'/':e.request;
    if(font){const h=await c.match(key);if(h)return h;const r=await fetch(e.request);if(r.ok||r.type==='opaque')c.put(key,r.clone());return r}
    const net=fetch(e.request).then(r=>{if(r.ok&&!r.redirected&&r.type==='basic')c.put(key,r.clone());return r});
    const old=await c.match(key);if(!old)return net;
    return Promise.race([net.catch(()=>old),new Promise(r=>setTimeout(()=>r(old),5000))])})())});
