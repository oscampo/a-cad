// Recortar donde el corte es un toque, no un cruce: un arco que termina tangente a la línea, aunque al radio le falte el último decimal.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addArc, addCircle } from '../src/model.js';
import { trimAt, cutsOf } from '../src/edit.js';
const est = { color: 'auto', w: 2, ltype: 'continua', ls: 1 }, xy = (d, l) => [d.lines[l].a, d.lines[l].b].map((p) => [d.pts[p].x, d.pts[p].y]);
for (const r of [50, 49.99999999999993, 50.00000000000007]) { // un arco entre dos lados, tangente a los dos y al de arriba
  const d = newDoc(), P = (x, y) => addPoint(d, x, y), izq = addLine(d, P(-50, 35), P(-50, 120), est), der = addLine(d, P(50, 120), P(50, 35), est), sup = addLine(d, P(-50, 120), P(50, 120), est), a = addArc(d, P(0, 70), P(50, 70), P(-50, 70), r, est);
  assert.deepEqual(cutsOf(d, 'ln', sup).cuts.map((c) => Math.round(c.x) + 0), [0], `tangente a mitad del arco, r=${r}`);
  const q = trimAt(d, 'ln', izq, { x: -50, y: 50 }); assert.ok(!q.deleted && q.pieces.length === 1, `r=${r}: queda el tramo de arriba`); assert.deepEqual(xy(d, q.pieces[0]), [[-50, 70], [-50, 120]]);
  const s = trimAt(d, 'ln', der, { x: 50, y: 100 }); assert.deepEqual(xy(d, s.pieces[0]), [[50, 70], [50, 35]]);
}
{ // un círculo que toca la línea en un punto la corta ahí; uno que no llega, no
  const d = newDoc(), P = (x, y) => addPoint(d, x, y), l = addLine(d, P(0, 0), P(100, 0), est); addCircle(d, P(30, 10), 10, est); addCircle(d, P(70, 10), 9.99, est); assert.deepEqual(cutsOf(d, 'ln', l).cuts.map((c) => Math.round(c.x) + 0), [30]);
}
{ // un arco cortado por la línea que termina sobre él; y una línea con otra que termina sobre ella
  const d = newDoc(), P = (x, y) => addPoint(d, x, y), a = addArc(d, P(0, 0), P(10, 0), P(-10, 0), 10, est); addLine(d, P(0, 10), P(0, 30), est); assert.equal(cutsOf(d, 'ar', a).cuts.length, 1);
  const l = addLine(d, P(20, 0), P(60, 0), est); addLine(d, P(40, 0), P(40, 9), est); assert.equal(cutsOf(d, 'ln', l).cuts.length, 1, 'un solo corte, no dos');
}
console.log('recorta-tangente: ok');
