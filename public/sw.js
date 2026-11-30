/*
 * Hampatu Ayllu · service worker: la app abre rápido y, sin cobertura, muestra lo último que se cargó.
 * Al publicar (npm run build), vite.config.js pone la versión y la lista de archivos de la app;
 * así cada versión nueva sustituye a la anterior y borra lo viejo.
 * Las fotos públicas de la comunidad (Supabase) se guardan aparte, en «fotos-hampatu», para verlas
 * sin conexión; esas no se borran al cambiar de versión (solo las más antiguas cuando hay muchas).
 */
const VERSION = "__VERSION__";
const CACHE = "hampatu-" + VERSION;
const BASE = ["/", "/manifest.webmanifest", "/icon-192.png?v=11", "/apple-touch-icon.png?v=11", "/img/logo-claro.svg?v=12", "/img/logo-noche.svg?v=12",
  "/img/faja-ranas-v2.webp", "/img/faja-zigzag.webp", "/img/faja-tejido.webp", "/img/tejido-fondo-640-v2.webp",
  "/img/med-rana-v2.webp", "/img/med-cerro-laguna.webp", "/img/med-quenua.webp", "/img/med-laguna.webp",
  "/img/med-lupino.webp", "/img/med-rana-2-v2.webp", "/img/med-ichu.webp", "/img/med-cerro.webp"];
const APP = [/*__PRECACHE__*/];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE.concat(APP))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("hampatu-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const guardar = (req, res) => { if (res && res.ok && res.type === "basic") caches.open(CACHE).then((c) => c.put(req, res)); };
const OPC = { ignoreVary: true, ignoreSearch: false };
/* Fotos públicas (avisos, perfiles, proyectos): primero lo guardado; si no está, de la red y se guarda.
   Se piden con CORS para que el navegador las guarde con su tamaño real. */
const FOTOS = "fotos-hampatu", MAX_FOTOS = 400;
const recortarFotos = () => caches.open(FOTOS).then((c) => c.keys().then((ks) => Promise.all(ks.slice(0, Math.max(0, ks.length - MAX_FOTOS)).map((k) => c.delete(k)))));
const foto = (req) => caches.open(FOTOS).then((c) => c.match(req.url).then((hit) => hit || fetch(req.url, { mode: "cors", credentials: "omit" }).then((res) => {
  if (res.ok) c.put(req.url, res.clone()).then(recortarFotos).catch(() => {});
  return res;
}).catch(() => fetch(req))));
const primeroCache = (req) => caches.match(req, OPC).then((hit) => hit || fetch(req).then((res) => { guardar(req, res.clone()); return res; }));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    if (url.pathname.includes("/storage/v1/object/public/") && req.destination === "image") e.respondWith(foto(req));
    return; // la base de datos y lo privado van siempre a la red (lo guarda la app en el móvil: src/lib/sinconexion.js)
  }
  if (url.pathname.startsWith("/audio/")) return; // la música va por trozos (Range) directa del servidor, sin guardar
  if (url.pathname.startsWith("/api/")) return; // donaciones y pagos: siempre al servidor, nunca de la caché
  if (req.mode === "navigate") {
    // la página: primero la red (para tener lo último) y, sin conexión, la guardada
    e.respondWith(fetch(req).then((res) => { guardar("/", res.clone()); return res; }).catch(() => caches.match("/", OPC)));
    return;
  }
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/img/")) { e.respondWith(primeroCache(req)); return; }
  e.respondWith(fetch(req).then((res) => { guardar(req, res.clone()); return res; }).catch(() => caches.match(req, OPC)));
});
