// Cache the empty voucher page only. The reservation data lives in IndexedDB.
const page = new URL('./index.html',self.location.href);
const cacheName = 'tokyo-dec26-vouchers-v1-' + page.pathname;
const directory = new URL('./',page);

self.addEventListener('install',event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.add(new Request(page,{cache:'reload'}));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch',event => {
  if (event.request.mode !== 'navigate' || event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== page.origin || ![page.pathname,directory.pathname].includes(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(event.request,{signal:AbortSignal.timeout(2400)});
      if (response.ok) {
        await cache.put(page,response.clone()).catch(() => {});
        return response;
      }
    } catch {}
    return await cache.match(page) || Response.error();
  })());
});
