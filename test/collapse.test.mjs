// Una resolucion que dejaria una linea (o un circulo) en longitud o radio cero se rechaza y el dibujo queda como estaba.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCircle, addCon } from '../src/model.js';
import { initSolver, solve, collapseRecent } from '../src/solver.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const snap = (d) => JSON.stringify([d.pts, d.circles]);
const mk = () => { const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 3, 0), l = addLine(d, a, b); return { d, a, b, l }; };
t('arrastrar un extremo encima del otro: se rechaza, nada cambia y se dice que linea', () => {
  const { d, a, b, l } = mk(), before = snap(d);
  const r = solve(d, [{ id: b, x: 0, y: 0 }]);
  assert.equal(r.ok, false); assert.deepEqual(r.collapse, [l]); assert.deepEqual(collapseRecent(), [l]); assert.equal(snap(d), before);
});
t('un arrastre normal sigue funcionando y limpia el aviso', () => {
  const { d, b } = mk(); const r = solve(d, [{ id: b, x: 2, y: 1 }]);
  assert.equal(r.ok, true); assert.equal(collapseRecent(), null); assert.ok(Math.hypot(d.pts[b].x, d.pts[b].y) > 1);
});
t('si una restriccion quiere longitud cero (extremos coincidentes) no es un colapso', () => {
  const { d, a, b } = mk(); addCon(d, { t: 'COI', refs: [a, b] });
  const r = solve(d, []); assert.equal(r.ok, true); assert.equal(r.collapse, undefined);
});
t('un circulo que quedaria con radio cero tambien se rechaza', () => {
  const d = newDoc(), c = addPoint(d, 0, 0), ci = addCircle(d, c, 2);
  const k = addCon(d, { t: 'RAD', refs: [ci], v: 2 }); assert.equal(solve(d, []).ok, true);
  d.cons[k].v = 0; const before = snap(d), r = solve(d, []);
  assert.equal(r.ok, false); assert.deepEqual(r.collapse, [ci]); assert.equal(snap(d), before);
});
console.log(`collapse: ${passed} ok`);
