// Una resolucion que dejaria una linea (o un circulo) en longitud o radio cero se rechaza y el dibujo queda como estaba.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addCircle, addCon } from '../src/model.js';
import { initSolver, solve, collapseRecent, addConsSolved, takeLastFail } from '../src/solver.js';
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
const ang = (d, l) => { const a = d.pts[d.lines[l].a], b = d.pts[d.lines[l].b]; return Math.atan2(b.y - a.y, b.x - a.x); };
const len = (d, l) => Math.hypot(d.pts[d.lines[l].a].x - d.pts[d.lines[l].b].x, d.pts[d.lines[l].a].y - d.pts[d.lines[l].b].y);
t('Vertical a una linea horizontal libre: gira y conserva el largo (dibujo real, l2138)', () => {
  const { d, a, l } = mk(); d.pts[a].fixed = true;
  assert.equal(addConsSolved(d, [{ t: 'V', refs: [l] }]).ok, true);
  assert.ok(Math.abs(Math.cos(ang(d, l))) < 1e-6); assert.ok(Math.abs(len(d, l) - 3) < 1e-6); assert.deepEqual([d.pts[a].x, d.pts[a].y], [0, 0], 'el extremo fijo no se mueve');
  assert.equal(Object.keys(d.cons).length, 1); assert.equal(collapseRecent(), null); assert.equal(takeLastFail(), null, 'no queda como fallo');
});
t('Horizontal, Paralela y Perpendicular tambien giran; solo cambia lo necesario', () => {
  for (const k of ['H', 'PAR', 'PERP']) {
    const d = newDoc(), r = addLine(d, addPoint(d, 0, 0), addPoint(d, k === 'PERP' ? 0 : 10, k === 'PERP' ? 10 : 0)), l = addLine(d, addPoint(d, 20, 0), addPoint(d, 20, 4)); for (const p of [d.lines[r].a, d.lines[r].b]) d.pts[p].fixed = true;
    assert.equal(addConsSolved(d, [{ t: k, refs: k === 'H' ? [l] : [r, l] }]).ok, true, k); assert.ok(Math.abs(Math.sin(ang(d, l))) < 1e-6, k); assert.ok(Math.abs(len(d, l) - 4) < 1e-6, k);
  }
});
t('si las otras relaciones no la dejan girar, se rechaza, nada cambia y el aviso lo sabe', () => {
  const { d, a, b, l } = mk(), g = addLine(d, addPoint(d, -9, 0), addPoint(d, 9, 0)); for (const p of [d.lines[g].a, d.lines[g].b]) d.pts[p].fixed = true;
  addCon(d, { t: 'PONL', refs: [a, g] }); addCon(d, { t: 'PONL', refs: [b, g] }); // los dos extremos sobre una recta horizontal
  const before = JSON.stringify(d), r = addConsSolved(d, [{ t: 'V', refs: [l] }]);
  assert.equal(r.ok, false); assert.equal(JSON.stringify(d), before); assert.deepEqual([...collapseRecent()], [l]); assert.equal(collapseRecent().turn, true); assert.ok(takeLastFail());
});
console.log(`collapse: ${passed} ok`);
