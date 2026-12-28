const id='rmr-black-v10-001',files=['./','./index.html','./RMR-Icon.png','./manifest.webmanifest']
self.addEventListener('install',e=>e.waitUntil(caches.open(id).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'}))))))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(id).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))})

self.addEventListener('message',e=>{if(e.data==='RMR_ACTIVATE')e.waitUntil(self.skipWaiting())})
