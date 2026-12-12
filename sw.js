/* МалярПро — Service Worker: офлайн-запуск с экрана «Домой» + кэш тайлов карты */
const V='malyarpro-v6';
const TILES='malyarpro-tiles',TILE_MAX=500;
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.allSettled(SHELL.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==TILES).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function trimTiles(){const c=await caches.open(TILES);const k=await c.keys();for(let i=0;i<k.length-TILE_MAX;i++)await c.delete(k[i])}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.hostname==='nominatim.openstreetmap.org')return;                       // геокодер — только сеть
  if(/(^|\.)tile\.openstreetmap\.org$/.test(u.hostname)){                      // тайлы: cache-first, до 500 шт
    e.respondWith(caches.open(TILES).then(async c=>{const hit=await c.match(r);if(hit)return hit;
      const res=await fetch(r);if(res.ok){c.put(r,res.clone()).then(trimTiles)}return res}));return}
  if(u.hostname==='cdnjs.cloudflare.com'){                                      // Leaflet: cache-first
    e.respondWith(caches.open(V).then(async c=>(await c.match(r))||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res})));return}
  if(u.origin!==location.origin)return;
  // приложение: мгновенно из кэша, в фоне подтягиваем обновление (stale-while-revalidate)
  e.respondWith(caches.open(V).then(async c=>{const key=r.mode==='navigate'?'./index.html':r;
    const hit=(await c.match(key,{ignoreSearch:true}))||(r.mode==='navigate'?await c.match('./',{ignoreSearch:true}):null);
    const net=fetch(r).then(res=>{if(res.ok)c.put(key,res.clone());return res}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    return (await net)||new Response('<h1 style="font-family:sans-serif">МалярПро: нет сети и нет кэша</h1><p>Откройте приложение один раз при работающем сервере.</p>',{headers:{'Content-Type':'text/html; charset=utf-8'}})}))});
