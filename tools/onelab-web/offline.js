// Alcance exclusivo del servidor local del prototipo.
const cache = 'acad-placa-v1';
const rutas = ['./', './index.html', './panel.mjs', './worker.mjs',
  './local/a.geo', './local/a.pro', './local/gmsh.mjs', './local/libgmsh.mjs', './local/libgmsh.wasm'];
const urls = new Set(rutas.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', e => {
  e.waitUntil(caches.open(cache).then(c => c.addAll([...urls])));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !urls.has(e.request.url)) return;
  e.respondWith(fetch(e.request).catch(() => caches.open(cache).then(c => c.match(e.request))));
});
