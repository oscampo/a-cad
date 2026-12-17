// Lista de archivos recientes (recents.js): orden, reemplazo por nombre, limite e inventario de lo que sale.
import assert from 'node:assert/strict';
import { addRecent, removeRecent, makeRecent, isEmptyDoc, tabItems, MAX_RECENT } from '../src/recents.js';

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

// Pestañas: orden fijo (por ord, no por fecha de uso), la activa en su lugar, y los sin nombre numerados
{
  const a = { ...mk('a', 100), ord: 10 }, b = { ...mk('b', 200), ord: 30, dirty: true }, u = { ...mk('', 150), ord: 40 };
  let it = tabItems([b, a, u], { ord: 20, name: 'cur', dirty: false });
  assert.deepEqual(it.map((q) => q.label), ['a', 'cur', 'b*', 'sin nombre']);
  assert.deepEqual(it.map((q) => q.cur), [false, true, false, false]);
  // usar una pestaña no cambia su lugar: aunque 'a' se haya guardado despues (at mayor), su ord es el mismo
  it = tabItems([{ ...a, at: 999 }, b], { ord: 20, name: '', dirty: true });
  assert.deepEqual(it.map((q) => q.label), ['a', 'sin nombre*', 'b*']);
  it = tabItems([u], { ord: 50, name: '', dirty: false });
  assert.deepEqual(it.map((q) => q.label), ['sin nombre', 'sin nombre 2'], 'dos sin nombre: el segundo numerado');
  assert.equal(makeRecent(doc, { name: 'x', docJson: '{}', ord: 7, now: 99 }).ord, 7);
  assert.equal(makeRecent(doc, { name: 'x', docJson: '{}', now: 99 }).ord, 99);
  console.log('recents: pestañas ok');
}
