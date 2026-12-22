// Cota radial entre circulos o arcos concentricos (DRAD) y «¿Que lo impide?» (findBlockers).
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addArc, addCircle, addCon } from '../src/model.js';
import { initSolver, solve } from '../src/solver.js';
import { dimValue, dimText, layoutDim, dragDim } from '../src/dims.js';
import { exportSVG } from '../src/export.js';
import { findBlockers } from '../src/blockers.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, a + ' != ' + b);
const arcs = () => {
  const d = newDoc(), c = addPoint(d, 0, 0);
  const mk = (r) => addArc(d, c, addPoint(d, r, 0), addPoint(d, 0, r), r);
  return { d, c, a: mk(2), b: mk(5) };
};
t('DRAD fija la diferencia de radios, entre arcos', () => {
  const { d, a, b } = arcs(); const k = addCon(d, { t: 'DRAD', refs: [a, b], v: 1 });
  assert.equal(solve(d, []).ok, true); near(d.arcs[b].r - d.arcs[a].r, 1);
  near(dimValue(d, d.cons[k]), 1); assert.equal(dimText(d, d.cons[k]), '1');
});
t('DRAD entre un circulo y un arco concentricos', () => {
  const { d, c, b } = arcs(); const ci = addCircle(d, c, 1); addCon(d, { t: 'DRAD', refs: [ci, b], v: 0.5 });
  assert.equal(solve(d, []).ok, true); near(d.arcs[b].r - d.circles[ci].r, 0.5);
});
t('la linea de cota va sobre un radio, del arco menor al mayor, y se puede girar', () => {
  const { d, a, b } = arcs(); const k = addCon(d, { t: 'DRAD', refs: [a, b], v: 3 }), view = { s: 100, ox: 0, oy: 0 };
  const L = layoutDim(d, d.cons[k], view), [p, q] = [L.arrows[0], L.arrows[1]];
  near(Math.hypot(p.x, p.y), 200, 1e-6); near(Math.hypot(q.x, q.y), 500, 1e-6); near(p.x * q.y - p.y * q.x, 0, 1e-3);
  assert.equal(dragDim(d, d.cons[k], view, { x: 350, y: 0 }), true); near(d.cons[k].ang, 0); near(d.cons[k].lt, 0.5);
  assert.ok(exportSVG(d).includes('>3<'));
});
t('findBlockers: nombra lo que impide la cota y deja en paz lo que no estorba', () => {
  const d = newDoc(), p = (x, y) => addPoint(d, x, y);
  const a = p(0, 0), b = p(4, 0), c = p(0, 5), e = p(4, 5), l = addLine(d, a, b), m = addLine(d, c, e);
  const h = addCon(d, { t: 'H', refs: [m] }), len = addCon(d, { t: 'DIST', refs: [a, b], v: 4, hidden: true });
  assert.equal(solve(d, []).ok, true);
  const apply = (x) => { addCon(x, { t: 'DIST', refs: [a, b], v: 6 }); return solve(x, []).ok; };
  const before = JSON.stringify(d), r = findBlockers(d, apply);
  assert.deepEqual(r.ids, [len]); assert.ok(!r.ids.includes(h)); assert.equal(r.partial, false); assert.ok(l);
  assert.equal(JSON.stringify(d), before);
});
t('findBlockers: si ni quitando todo cabe, lo dice', () => {
  const d = newDoc(), a = addPoint(d, 0, 0), b = addPoint(d, 4, 0); addCon(d, { t: 'DIST', refs: [a, b], v: 4 });
  assert.equal(findBlockers(d, () => false).ids, null);
});
console.log(`drad: ${passed} ok`);
