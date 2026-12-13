// Aislamiento del almacenamiento de una vista previa (rama publicada en /preview/<rama>/ del mismo sitio que la version de uso).
// Todas las paginas de oscampo.github.io comparten origen, y por tanto localStorage e IndexedDB: sin esto, una rama en prueba leeria y pisaria el autoguardado,
// los ajustes y la sesion de GitHub de la version real. Con el alcance puesto, cada clave de localStorage/sessionStorage lleva el prefijo «pv:<nombre>:»,
// y la base de IndexedDB lleva el nombre de la vista previa. Lo de la version real no se ve ni se toca (y al reves). Pruebas en test/storagescope.test.mjs.
export const scopePrefix = (name) => 'pv:' + name + ':';

// g: el objeto global (en pruebas, uno falso con Storage e indexedDB). Devuelve el prefijo.
export function installScope(name, g = globalThis) {
  const P = scopePrefix(name), SP = g.Storage?.prototype;
  if (SP) {
    const get = SP.getItem, set = SP.setItem, del = SP.removeItem, key = SP.key, len = Object.getOwnPropertyDescriptor(SP, 'length')?.get;
    const keys = (st) => { const out = [], n = len.call(st); for (let i = 0; i < n; i++) { const k = key.call(st, i); if (k !== null && k.startsWith(P)) out.push(k.slice(P.length)); } return out; };
    SP.getItem = function (k) { return get.call(this, P + k); };
    SP.setItem = function (k, v) { return set.call(this, P + k, v); };
    SP.removeItem = function (k) { return del.call(this, P + k); };
    SP.key = function (i) { const ks = keys(this); return i >= 0 && i < ks.length ? ks[i] : null; };
    SP.clear = function () { for (const k of keys(this)) del.call(this, P + k); };
    if (len) Object.defineProperty(SP, 'length', { configurable: true, get() { return keys(this).length; } });
  }
  const idb = g.indexedDB;
  if (idb && typeof idb.open === 'function') {
    const open = idb.open.bind(idb), del = idb.deleteDatabase?.bind(idb);
    idb.open = (n, ...a) => open(P + n, ...a);
    if (del) idb.deleteDatabase = (n, ...a) => del(P + n, ...a);
  }
  return P;
}
