const CACHE='metropunk-096-possession-p11-01';
const FILES=["./", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(url=>new Request(url,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('metropunk-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  const root=new URL('./',self.registration.scope);
  if(request.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===root.pathname+'index.html')){
    event.respondWith(caches.open(CACHE).then(cache=>cache.match(root.href).then(hit=>hit||fetch(request))));
    return;
  }
  if(FILES.slice(1).some(file=>new URL(file,root).href===url.href))event.respondWith(caches.open(CACHE).then(cache=>cache.match(request).then(hit=>hit||fetch(request))));
});
