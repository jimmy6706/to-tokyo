// Only the public Pages shell is eligible. No API data, provider tiles, or room URLs.
const root = new URL('./',self.location.href);
const prefix = 'tokyo-static-' + root.pathname + '-';
const version = prefix + '20261219-2';
const font = new URL('vendor/pretendard/PretendardVariable.woff2',root).href;
const page = new URL('index.html',root).href;
const shell = ['index.html','stage2.css','stage2.js','trip-planner.js','route-map.js','journey-guide.js',
  'fx.js','tax-free.js','fx.css','ledger.js','expenses.js','expenses.css','vendor/pretendard/font.css',
  'apple-touch-icon.png','favicon-16.png','favicon-32.png',
  'vendor/leaflet/leaflet.css','vendor/leaflet/leaflet.js'].map(path=>new URL(path,root).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache = await caches.open(version);
  await cache.addAll(shell.map(url=>new Request(url,{cache:'reload',credentials:'omit'})));
  await cache.add(new Request(font,{credentials:'omit',signal:AbortSignal.timeout(12000)})).catch(()=>{});
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key!==version) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== root.origin) return;
  const key = url.pathname === root.pathname ? page : url.origin + url.pathname;
  if (key===font) {
    event.respondWith((async()=>{
      const cache=await caches.open(version);
      const saved=await cache.match(font);
      if (saved) return saved;
      const response=await fetch(request);
      if (response.ok) await cache.put(font,response.clone()).catch(()=>{});
      return response;
    })());
    return;
  }
  if (!shell.includes(key)) return;
  event.respondWith((async()=>{
    const cache = await caches.open(version);
    try {
      const response = await fetch(request,{cache:'no-cache',signal:AbortSignal.timeout(4000)});
      if (response.ok && !response.redirected) return response;
    } catch {}
    return await cache.match(key) || Response.error();
  })());
});
