// Lista de archivos recientes (recents.js): orden, reemplazo por nombre, limite e inventario de lo que sale.
import assert from 'node:assert/strict';
import { addRecent, removeRecent, makeRecent, isEmptyDoc, MAX_RECENT } from '../src/recents.js';

const doc = { pts: { p1: {} }, texts: { t1: {} }, lines: {} };
const mk = (name, at) => makeRecent(doc, { name, docJson: '{}', now: at });

assert.ok(isEmptyDoc({ pts: {}, texts: {}, lines: {} }) && isEmptyDoc(null) && !isEmptyDoc(doc));
const e = mk('a', 5);
assert.equal(e.pts, 1); assert.equal(e.tx, 1); assert.equal(e.name, 'a');

let r = addRecent([], mk('a', 1));
r = addRecent(r.list, mk('b', 2));
assert.deepEqual(r.list.map((q) => q.name), ['b', 'a'], 'la mas nueva primero');
const a2 = mk('a', 3);
r = addRecent(r.list, a2);
assert.deepEqual(r.list.map((q) => q.name), ['a', 'b'], 'mismo nombre: reemplaza');
assert.equal(r.list.length, 2); assert.equal(r.dropped.length, 1, 'el reemplazado sale del almacen');
// sin nombre: nunca se reemplazan entre si
r = addRecent(addRecent([], mk('', 1)).list, mk('', 2));
assert.equal(r.list.length, 2);
// limite
let l = [];
for (let i = 0; i < MAX_RECENT + 3; i++) { const x = addRecent(l, mk('f' + i, i + 1)); l = x.list; if (i >= MAX_RECENT) assert.equal(x.dropped.length, 1); }
assert.equal(l.length, MAX_RECENT); assert.equal(l[0].name, 'f' + (MAX_RECENT + 2)); assert.ok(!l.some((q) => q.name === 'f0'));
assert.deepEqual(removeRecent(l, l[0].id).length, MAX_RECENT - 1);
console.log('recents: lista ok');
