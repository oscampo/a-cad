// Service worker: uso sin conexion y actualizacion automatica.
// Red primero: la pagina (navegacion) se pide siempre con revalidacion («no-cache», una peticion condicional barata), asi una web app de
// pantalla de inicio no se queda con un index.html viejo por la cache HTTP de GitHub Pages (max-age=600). Sin conexion se usa la copia local.
// Solo se atiende lo del mismo origen: las llamadas a la API de GitHub (con el token del usuario) nunca se guardan en la cache.
const CACHE = 'ipad-cad-v2';

// El motor de femsolve (25 MB) va en una carpeta con el resumen de su contenido: nunca cambia, así que se busca primero en la cache.
// Al llegar una versión nueva se borran las anteriores.
// Igual el núcleo 3D (23 MB): Vite pone el resumen del contenido en su nombre.
const MOTOR = /^(.*\/motor\/)[0-9a-f]{12}\/|^(.*\/assets\/replicad_single-)[\w-]{8}\.wasm$/;
async function motor(rq) {
  const c = await caches.open(CACHE), hay = await c.match(rq);
  if (hay) return hay;
  const r = await fetch(rq);
  if (r.ok) {
    const [carpeta, a, b] = MOTOR.exec(rq.url), base = a ?? b;
    for (const k of await c.keys()) { const m = MOTOR.exec(k.url); if (m && (m[1] ?? m[2]) === base && m[0] !== carpeta) await c.delete(k); }
    await c.put(rq, r.clone()).catch(() => {}); // sin espacio: se usa igual, solo que no queda guardado
  }
  return r;
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
));

self.addEventListener('fetch', (e) => {
  const rq = e.request;
  if (rq.method !== 'GET' || new URL(rq.url).origin !== self.location.origin) return;
  if (MOTOR.test(rq.url)) { e.respondWith(motor(rq)); return; }
  const fresh = rq.mode === 'navigate' ? fetch(rq, { cache: 'no-cache' }) : fetch(rq);
  e.respondWith(
    fresh.then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(rq, copy)).catch(() => {}); }
      return r;
    }).catch(() => caches.match(rq, { ignoreSearch: true }).then((r) => r || (rq.mode === 'navigate' ? caches.match('./') : undefined)))
  );
});
