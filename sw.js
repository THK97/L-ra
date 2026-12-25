const version='laera-73308a15b4f05d',scope=self.registration.scope,cacheId=scope+version
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheId).then(c=>c.addAll(['./index.html','./manifest.webmanifest','./icon.svg']))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(scope+'laera-')&&k!==cacheId).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||!r.url.startsWith(scope)||r.headers.has('Authorization'))return
 const rel=r.url.slice(scope.length).split('?')[0]
 if(!['','index.html','manifest.webmanifest','icon.svg'].includes(rel))return
 e.respondWith(caches.open(cacheId).then(c=>c.match('./'+(rel||'index.html'))).then(hit=>hit||fetch(r)))
})