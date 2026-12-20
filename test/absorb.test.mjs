// Lo recien agregado que el dibujo ya implicaba no deja redundantes: la cota queda de referencia y la relacion no se agrega.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCon } from '../src/model.js';
import { initSolver, solve, redundantCons, absorbRedundantCons } from '../src/solver.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const rect = () => {
  const d = newDoc();
  const p = [addPoint(d, 0, 0), addPoint(d, 10, 0), addPoint(d, 10, 6), addPoint(d, 0, 6)];
  const l = [addLine(d, p[0], p[1]), addLine(d, p[1], p[2]), addLine(d, p[2], p[3]), addLine(d, p[3], p[0])];
  addCon(d, { t: 'H', refs: [l[0]] }); addCon(d, { t: 'V', refs: [l[1]] }); addCon(d, { t: 'H', refs: [l[2]] });
  addCon(d, { t: 'DIST', refs: [p[0], p[1]], v: 10 }); addCon(d, { t: 'DIST', refs: [p[1], p[2]], v: 6 });
  return { d, p, l };
};
const add = (d, k) => { const before = new Set(Object.keys(d.cons)); addCon(d, k); assert.ok(solve(d, []).ok); return Object.keys(d.cons).filter((i) => !before.has(i)); };

t('una cota ya determinada queda de referencia y el dibujo sin redundantes', () => {
  const { d, p, l } = rect();
  add(d, { t: 'V', refs: [l[3]] });
  const ids = add(d, { t: 'DIST', refs: [p[0], p[2]], v: Math.hypot(10, 6) });
  const r = absorbRedundantCons(d, ids);
  assert.deepEqual(r.dims, ids); assert.deepEqual(r.rels, []);
  assert.equal(d.cons[ids[0]].ref, true);
  assert.deepEqual(redundantCons(d), []);
});

t('una relacion que ya se cumple por otras no se agrega', () => {
  const { d, l } = rect();
  add(d, { t: 'V', refs: [l[3]] });
  const ids = add(d, { t: 'PAR', refs: [l[0], l[2]] }); // ya paralelas por H y H
  const r = absorbRedundantCons(d, ids);
  assert.deepEqual(r.rels, ids);
  assert.equal(d.cons[ids[0]], undefined);
  assert.deepEqual(redundantCons(d), []);
});

t('lo que aporta informacion se queda tal cual', () => {
  const { d, l } = rect();
  const ids = add(d, { t: 'V', refs: [l[3]] });
  const r = absorbRedundantCons(d, ids);
  assert.deepEqual([r.dims, r.rels], [[], []]);
  assert.ok(d.cons[ids[0]]);
});

t('solo toca los ids dados: un redundante anterior no se modifica', () => {
  const { d, l } = rect();
  add(d, { t: 'V', refs: [l[3]] });
  const old = add(d, { t: 'PAR', refs: [l[0], l[2]] });
  const r = absorbRedundantCons(d, []);
  assert.deepEqual([r.dims, r.rels], [[], []]);
  assert.ok(d.cons[old[0]], 'la redundante anterior sigue ahi');
});

console.log(`\n${passed} pruebas OK`);
