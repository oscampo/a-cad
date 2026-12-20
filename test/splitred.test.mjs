// Dividir no debe dejar restricciones redundantes al repartir RAD/EQR entre los trozos.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addArc, addCircle, addCon } from '../src/model.js';
import { splitElement } from '../src/split.js';
import { initSolver, solve, redundantCons } from '../src/solver.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const types = (d) => Object.values(d.cons).map((k) => k.t).sort().join(',');

t('circulo con RAD dividido en 3: una RAD (en el primer trozo) y la cadena de EQR', () => {
  const d = newDoc(); const c = addPoint(d, 0, 0); const id = addCircle(d, c, 10);
  addCon(d, { t: 'RAD', refs: [id], v: 10 });
  const s = Math.sqrt(3) / 2 * 10;
  const r = splitElement(d, id, [addPoint(d, 10, 0), addPoint(d, -5, s), addPoint(d, -5, -s)]);
  assert.ok(r.ok);
  assert.equal(types(d), 'EQR,EQR,RAD');
  assert.deepEqual(redundantCons(d), [], 'ni la cadena ni la RAD se ofrecen como redundantes');
  assert.ok(solve(d).ok !== false);
});

t('arco con RAD dividido en 2: una RAD en el primer trozo y una EQR', () => {
  const d = newDoc(); const c = addPoint(d, 0, 0);
  const id = addArc(d, c, addPoint(d, 10, 0), addPoint(d, -10, 0), 10);
  addCon(d, { t: 'RAD', refs: [id], v: 10 });
  const r = splitElement(d, id, [addPoint(d, 0, 10)]);
  assert.ok(r.ok);
  assert.equal(types(d), 'EQR,RAD');
  solve(d);
  assert.deepEqual(redundantCons(d), []);
});

t('EQR con otro circulo: solo el primer trozo la hereda', () => {
  const d = newDoc(); const c = addPoint(d, 0, 0); const id = addCircle(d, c, 10);
  const o = addCircle(d, addPoint(d, 40, 0), 10);
  addCon(d, { t: 'EQR', refs: [id, o] });
  const s = Math.sqrt(3) / 2 * 10;
  const r = splitElement(d, id, [addPoint(d, 10, 0), addPoint(d, -5, s)]);
  assert.ok(r.ok);
  const eqr = Object.values(d.cons).filter((k) => k.t === 'EQR');
  assert.equal(eqr.filter((k) => !k.chain).length, 1, 'solo el primer trozo conserva la EQR con el otro circulo');
  assert.equal(eqr.length, 2, 'mas la cadena entre los 2 trozos');
  assert.ok(eqr.some((k) => !k.chain && k.refs.includes(o) && k.refs.includes(r.pieces[0])));
  assert.deepEqual(redundantCons(d), []);
});

t('cambiar la cota de radio despues de dividir mueve todos los trozos', () => {
  const d = newDoc(); const c = addPoint(d, 0, 0); const id = addCircle(d, c, 10);
  addCon(d, { t: 'RAD', refs: [id], v: 10 });
  const s = Math.sqrt(3) / 2 * 10;
  const r = splitElement(d, id, [addPoint(d, 10, 0), addPoint(d, -5, s), addPoint(d, -5, -s)]);
  const k = Object.values(d.cons).find((x) => x.t === 'RAD'); k.v = 20;
  solve(d);
  for (const pc of r.pieces) {
    const a = d.arcs[pc], C = d.pts[a.c];
    for (const q of [d.pts[a.a], d.pts[a.b]]) assert.ok(Math.abs(Math.hypot(q.x - C.x, q.y - C.y) - 20) < 1e-6);
    assert.ok(Math.abs(a.r - 20) < 1e-6);
  }
});

console.log(`\n${passed} pruebas OK`);
