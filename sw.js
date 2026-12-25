const version='laera-5bdbedf0771b0b',scope=self.registration.scope,cacheId=scope+version
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheId).then(c=>c.addAll(['./index.html','./manifest.webmanifest','./icon.svg']))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(scope+'laera-')&&k!==cacheId).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||!r.url.startsWith(scope)||r.headers.has('Authorization'))return
 const rel=r.url.slice(scope.length).split('?')[0]
 if(rel.startsWith('voice/')||rel==='voice-worker.js'){e.respondWith(caches.open(scope+'voice-alma-v1').then(async c=>{let hit=await c.match(r);if(hit)return hit;let res=await fetch(r);if(res.ok)await c.put(r,res.clone());return res}));return}
 if(!['','index.html','manifest.webmanifest','icon.svg'].includes(rel))return
 e.respondWith(caches.open(cacheId).then(c=>c.match('./'+(rel||'index.html'))).then(hit=>hit||fetch(r)))
})