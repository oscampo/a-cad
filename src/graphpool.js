// Web Workers para calcular los puntos de un campo f(x,y) en paralelo (ver computeGraphAsync en graphs.js y graphworker.js). Solo en el navegador.
// Cada calculo abre una sesion: los workers reciben una copia del dibujo y la formula, preparan una vez las variables que ve la grafica y despues
// evaluan lotes de puntos; un lote se reparte en partes iguales y las respuestas se juntan en el mismo orden. Si un worker falla, el pool queda
// marcado como roto y computeGraphAsync sigue calculando en la pagina.
let pool = null, seq = 0;

export function graphPool() {
  if (pool !== null) return pool || null;
  if (typeof Worker === 'undefined') { pool = false; return null; }
  const K = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 2) - 1)); // deja un nucleo para la pagina
  const ws = [], waiting = new Map();
  let broken = false;
  try {
    for (let i = 0; i < K; i++) ws.push(new Worker(new URL('./graphworker.js', import.meta.url), { type: 'module' }));
  } catch (e) { pool = false; return null; }
  const fail = (msg) => { broken = true; for (const h of waiting.values()) h.reject(new Error(msg)); waiting.clear(); };
  for (const w of ws) {
    w.onmessage = (ev) => { const m = ev.data, h = waiting.get(m.id); if (!h) return; waiting.delete(m.id); if (m.error) h.reject(new Error(m.error)); else h.resolve(m); };
    w.onerror = (ev) => { ev.preventDefault?.(); fail('worker: ' + (ev.message || 'error')); };
  }
  const ask = (w, msg) => new Promise((resolve, reject) => {
    if (broken) return reject(new Error('worker'));
    const id = ++seq;
    waiting.set(id, { resolve, reject });
    w.postMessage({ ...msg, id });
  });
  pool = {
    size: K,
    session(docJson, g, field) {
      const sid = ++seq, gg = { x: g.x, y: g.y, h: g.h, angles: g.angles };
      const ready = Promise.all(ws.map((w) => ask(w, { t: 'init', sid, doc: docJson, g: gg, field })));
      ready.catch(() => {});
      return {
        ready, // la preparacion (las variables del dibujo en cada worker): no cuenta como costo de los puntos
        async run(P) {
          await ready;
          const sz = Math.ceil(P.length / ws.length);
          const parts = await Promise.all(ws.map((w, i) => { const sl = P.slice(i * sz, (i + 1) * sz); return sl.length ? ask(w, { t: 'eval', sid, pts: sl }) : Promise.resolve({ vals: [] }); }));
          return parts.flatMap((m) => m.vals);
        },
      };
    },
  };
  return pool;
}
