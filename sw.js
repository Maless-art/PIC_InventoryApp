const CACHE = "pic-offline-v104";
const APP_FILES = ["/", "/index.html", "/manifest.webmanifest", "/logo_pic.png", "/logo_pic.ico"];
const XLSX_URL = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(APP_FILES);
    // Requiere conexión durante la primera instalación.
    try { await cache.add(new Request(XLSX_URL, {mode:"cors"})); }
    catch(err) { console.warn("Librería Excel no almacenada para offline", err); }
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith("pic-offline-") && k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const isXlsx = event.request.url === XLSX_URL;
  if (url.origin !== self.location.origin && !isXlsx) return;
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).then(response => {
      if(response.ok) { const copy=response.clone(); caches.open(CACHE).then(c=>c.put("/index.html",copy)); }
      return response;
    }).catch(async()=> (await caches.match("/index.html")) || Response.error()));
    return;
  }
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok) { const copy=response.clone(); caches.open(CACHE).then(c=>c.put(event.request,copy)); }
    return response;
  })));
});
