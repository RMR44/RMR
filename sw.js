const hashes={"./manifest.webmanifest": "1d788956b0e84b556b3da3fef01b7ea8c2138a3fe984798d930df27245d31d47", "./index.html": "48a20436c380e3b2288cef59d6d214857b7d43299cbe0f068c2564cc35891c80", "./Licenses.txt": "0aefc5346cda75687e9ffc4edff73bbad7286ff0b1aaad96821bff2d23b64e3a", "./Plates.json": "e3423d0f98ea703fe3b6bd554f91b7b08308dfe3d2a3886ba20420b46be1240a", "./RMR-Icon.png": "ef2fc7ddd807346a379119eb9b32e8acc754771c898737ae33d5a866d90f814e", "./Exercises.json": "81494610277ce56a40990d1fc7f1d49a37c059a128f424afa98e985f7e7502ce"}
async function verify(path,r){
 const buffer=await r.clone().arrayBuffer()
 const digest=await crypto.subtle.digest('SHA-256',buffer)
 if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!==hashes[path])throw Error('File version mismatch '+path)
}
const id='rmr-black-v14-001',files=['./','./index.html','./RMR-Icon.png','./manifest.webmanifest','./Exercises.json','./Plates.json','./Licenses.txt']
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(id)
 const page=await fetch('./index.html',{cache:'reload'})
 await verify('./index.html',page)
 if(!page.ok||!(await page.clone().text()).includes('RMR BLACK / 14.0'))throw Error('Incomplete RMR update')
 await Promise.all(files.slice(2).map(async path=>{
 const r=await fetch(path,{cache:'reload'})
 if(!r.ok)throw Error('Missing '+path)
 await verify(path,r)
 if(path.endsWith('.json')){
 const data=await r.clone().json()
 if(path==='./Exercises.json'?data.items?.length!==516:Object.keys(data).length!==474)throw Error('Incomplete guide file')
 }
 await cache.put(path,r)
 }))
 await cache.put('./',page.clone())
 await cache.put('./index.html',page)
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(id).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))})

self.addEventListener('message',e=>{if(e.data==='RMR_ACTIVATE')e.waitUntil(self.skipWaiting())})
