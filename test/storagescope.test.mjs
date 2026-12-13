// Vista previa: el almacenamiento de una rama publicada en /preview/<rama>/ no ve ni pisa el de la version real (mismo origen).
import assert from 'node:assert/strict';
import { installScope, scopePrefix } from '../src/storagescope.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };

// Un Storage de mentira, como el del navegador (metodos en el prototipo, length como accesor)
function fakeGlobal() {
  class Storage {
    constructor() { this.m = new Map(); }
    getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
    setItem(k, v) { this.m.set(k, String(v)); }
    removeItem(k) { this.m.delete(k); }
    key(i) { return [...this.m.keys()][i] ?? null; }
    clear() { this.m.clear(); }
    get length() { return this.m.size; }
  }
  const opened = [], deleted = [];
  return { Storage, localStorage: new Storage(), opened, deleted, indexedDB: { open: (n, v) => { opened.push([n, v]); return {}; }, deleteDatabase: (n) => { deleted.push(n); return {}; } } };
}

t('con el alcance puesto, las claves llevan el prefijo y la version real no se toca', () => {
  const g = fakeGlobal();
  g.localStorage.setItem('acad-doc', 'REAL'); // lo de la version real, escrito antes
  installScope('mi-rama', g);
  assert.equal(g.localStorage.getItem('acad-doc'), null); // la rama no ve el autoguardado real
  g.localStorage.setItem('acad-doc', 'PRUEBA');
  assert.equal(g.localStorage.getItem('acad-doc'), 'PRUEBA');
  assert.equal(g.localStorage.m.get('acad-doc'), 'REAL'); // lo real, intacto
  assert.equal(g.localStorage.m.get(scopePrefix('mi-rama') + 'acad-doc'), 'PRUEBA');
});

t('length, key y clear solo ven y tocan lo propio', () => {
  const g = fakeGlobal();
  g.localStorage.setItem('real1', 'a'); g.localStorage.setItem('real2', 'b');
  installScope('p', g);
  g.localStorage.setItem('x', '1'); g.localStorage.setItem('y', '2');
  assert.equal(g.localStorage.length, 2);
  assert.deepEqual([0, 1].map((i) => g.localStorage.key(i)).sort(), ['x', 'y']);
  assert.equal(g.localStorage.key(2), null);
  g.localStorage.removeItem('x');
  assert.equal(g.localStorage.length, 1);
  g.localStorage.clear();
  assert.equal(g.localStorage.length, 0);
  assert.equal(g.localStorage.m.size, 2); // las dos claves reales siguen
});

t('dos vistas previas no se ven entre si', () => {
  const g1 = fakeGlobal(); installScope('uno', g1); g1.localStorage.setItem('k', 'del uno');
  const g2 = fakeGlobal(); g2.localStorage.m = g1.localStorage.m; installScope('dos', g2);
  assert.equal(g2.localStorage.getItem('k'), null);
});

t('IndexedDB: la base lleva el nombre de la vista previa', () => {
  const g = fakeGlobal(); installScope('mi-rama', g);
  g.indexedDB.open('acad-data', 1); g.indexedDB.deleteDatabase('acad-data');
  assert.deepEqual(g.opened, [['pv:mi-rama:acad-data', 1]]);
  assert.deepEqual(g.deleted, ['pv:mi-rama:acad-data']);
});

t('sin Storage ni indexedDB no falla', () => { installScope('x', {}); });
console.log(passed + ' pruebas OK');
