// Permite usar la app sin internet. Solo guarda archivos propios, nada de otros sitios.
// El build reemplaza estas dos líneas (ver vite.config.ts)
const CACHE = "melocomo-dev";
const FILES = [];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "./productos.json", ...FILES])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("melocomo-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const save = async (req, res) => {
  if (res.ok) await (await caches.open(CACHE)).put(req, res.clone());
  return res;
};

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Los archivos de assets/ llevan su versión en el nombre: si ya está guardado, se usa
  if (url.pathname.includes("/assets/")) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => save(e.request, r))));
    return;
  }
  // Catálogo: abre con el guardado y se actualiza por detrás
  if (url.pathname.endsWith("/productos.json")) {
    const fresh = fetch(e.request).then((r) => save(e.request, r));
    e.waitUntil(fresh.catch(() => undefined));
    e.respondWith(caches.match(e.request).then((hit) => hit || fresh));
    return;
  }
  // Lo demás: primero internet; sin conexión, lo guardado
  e.respondWith(
    fetch(e.request).then((r) => save(e.request, r)).catch(async () => (await caches.match(e.request)) || (await caches.match("./")) || Response.error())
  );
});
