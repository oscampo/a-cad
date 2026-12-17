// Archivos recientes: al dejar un dibujo (nuevo, abrir otro, ejemplo, GitHub, o saltar a otro reciente) su copia queda guardada en este dispositivo
// (IndexedDB, base «acad-recent») para volver a el con un toque. Son COPIAS, no los archivos: la app no tiene acceso a la carpeta de donde se abrieron.
// La logica de la lista (puro, con pruebas en test/recents.test.mjs) va separada del almacen.
export const MAX_RECENT = 10;

// Un dibujo sin nada no se guarda como reciente.
export const isEmptyDoc = (d) => !d || (!Object.keys(d.pts || {}).length && !Object.keys(d.texts || {}).length && !Object.keys(d.lines || {}).length);

// Entrada de la lista: { id, name, at, json (el dibujo ya serializado), view, ghPath, fileSig (la firma del ultimo archivo guardado), dirty (habia cambios sin guardar), pts (cuantos puntos), tx (cuantos textos) }
export function makeRecent(doc, { name = '', view = null, ghPath = null, docJson, fileSig = null, dirty = false, ord = null, now = Date.now() } = {}) {
  return { id: now.toString(36) + Math.random().toString(36).slice(2, 7), name: String(name || ''), at: now, json: docJson, view, ghPath: ghPath || null, fileSig: fileSig || null, dirty: !!dirty, ord: ord || now, pts: Object.keys(doc.pts || {}).length, tx: Object.keys(doc.texts || {}).length };
}

// Las pestañas: el dibujo actual (cur: { ord, name, dirty }) y las copias, en un orden FIJO (ord: cuando cada dibujo abrio su lugar; no cambia al saltar de uno a otro).
// Un dibujo sin nombre se numera por su lugar («sin nombre», «sin nombre 2»…). Devuelve [{ cur, entry, name, dirty, label }].
export function tabItems(list, cur) {
  const items = [...list.map((e) => ({ cur: false, entry: e, ord: e.ord || e.at, name: e.name, dirty: !!e.dirty })), { cur: true, entry: null, ord: cur.ord || Infinity, name: cur.name || '', dirty: !!cur.dirty }].sort((a, b) => a.ord - b.ord);
  let n = 0;
  return items.map((t) => ({ ...t, label: (t.name || (++n > 1 ? 'sin nombre ' + n : 'sin nombre')) + (t.dirty ? '*' : '') }));
}

// Agrega e (la mas nueva primero). Un dibujo con el mismo nombre (no vacio) reemplaza al anterior: es el mismo archivo en otro momento. Pasa de max: se van los mas viejos.
// Devuelve { list, dropped } (dropped: los ids que salieron de la lista).
export function addRecent(list, e, max = MAX_RECENT) {
  const same = (q) => q.id === e.id || (e.name && q.name === e.name);
  const next = [e, ...list.filter((q) => !same(q))].sort((a, b) => b.at - a.at);
  const keep = next.slice(0, max);
  return { list: keep, dropped: [...list.filter(same), ...next.slice(max)].map((q) => q.id).filter((id) => !keep.some((q) => q.id === id)) };
}
export const removeRecent = (list, id) => list.filter((q) => q.id !== id);

// ---- almacen (IndexedDB). Todo con promesas; sin IndexedDB, falla y el que llama sigue sin lista.
const DB = 'acad-recent', STORE = 'files';
let dbp = null;
function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    if (typeof indexedDB === 'undefined') return rej(new Error('sin IndexedDB'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore(STORE, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error || new Error('no se pudo abrir IndexedDB'));
  });
  dbp.catch(() => { dbp = null; });
  return dbp;
}
const tx = (mode, fn) => open().then((db) => new Promise((res, rej) => {
  const t = db.transaction(STORE, mode), out = fn(t.objectStore(STORE));
  t.oncomplete = () => res(out?.result ?? out);
  t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('transaccion cancelada'));
}));
export const recentsAll = () => tx('readonly', (s) => s.getAll()).then((l) => (l || []).sort((a, b) => b.at - a.at));
export async function recentsPut(e, max = MAX_RECENT) {
  const { dropped } = addRecent(await recentsAll(), e, max);
  await tx('readwrite', (s) => { s.put(e); for (const id of dropped) s.delete(id); });
}
export const recentsDel = (id) => tx('readwrite', (s) => s.delete(id));
