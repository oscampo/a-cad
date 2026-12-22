// Arcos copiados por simetria que comparten un extremo con el original (sobre el eje): el dibujo se tiene que poder trasladar.
// Los puntos copiados se calculan aparte (seguidores) y entraban al solver como fijos: la regla del arco anclaba todo.
import assert from 'node:assert/strict';
import { newDoc, addPoint, addLine, addArc, addEllipse, addCon, clone } from '../src/model.js';
import { initSolver, solve } from '../src/solver.js';
import { mirrorCopy, circularArray } from '../src/edit.js';
await initSolver();
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const mk = () => {
  const d = newDoc(), p = addPoint(d, 0, 0), q = addPoint(d, 0, 50), axis = addLine(d, p, q);
  const c = addPoint(d, -10, 20), a = addPoint(d, 0, 20 + Math.sqrt(125)), b = addPoint(d, -25, 20), arc = addArc(d, c, a, b, 15);
  addCon(d, { t: 'V', refs: [axis] }); addCon(d, { t: 'PONL', refs: [a, axis] }); addCon(d, { t: 'RAD', refs: [arc], v: 15 }); addCon(d, { t: 'DISTPL', refs: [c, axis], v: 10 });
  addCon(d, { t: 'DIST', refs: [p, q], v: 50 }); addCon(d, { t: 'DIST', refs: [p, c], v: Math.hypot(10, 20) }); addCon(d, { t: 'DIST', refs: [p, b], v: Math.hypot(25, 20) }); // todo queda determinado respecto del eje
  const r = mirrorCopy(d, [{ k: 'ar', id: arc }], d.pts[p], d.pts[q], { axis });
  assert.ok(r.ok); assert.equal(solve(d, []).ok, true);
  return { d, p, c };
};
const moved = (d, before) => Object.keys(before.pts).map((i) => [d.pts[i].x - before.pts[i].x, d.pts[i].y - before.pts[i].y]);
t('arrastrar un punto del eje traslada original y copia juntos', () => {
  const { d, p } = mk(), before = clone(d);
  assert.equal(solve(d, [{ id: p, x: 30, y: -7 }]).ok, true);
  assert.ok(Math.hypot(d.pts[p].x - 30, d.pts[p].y + 7) < 1e-6, 'el punto llega a su destino: ' + d.pts[p].x + ',' + d.pts[p].y);
  for (const [x, y] of moved(d, before)) assert.ok(Math.hypot(x - 30, y + 7) < 1e-6, 'todo se mueve igual');
});
t('la copia sigue siendo simetrica al cambiar la distancia al eje', () => {
  const { d, c, p } = mk(); const k = Object.values(d.cons).find((x) => x.t === 'DISTPL'); k.v = 12;
  for (const [id, x] of Object.entries(d.cons)) if (x.t === 'DIST' && x.refs[0] === p && x.refs[1] !== d.lines[Object.keys(d.lines)[0]].b) delete d.cons[id];
  assert.equal(solve(d, []).ok, true);
  const xs = Object.values(d.arcs).map((a) => d.pts[a.c].x).sort((a, b) => a - b); const ax = d.pts[p].x; assert.ok(Math.abs(xs[0] + xs[1] - 2 * ax) < 1e-6, 'centros simétricos respecto del eje'); assert.ok(Math.abs(Math.abs(d.pts[c].x - ax) - 12) < 1e-6, 'el original queda a 12');
  for (const a of Object.values(d.arcs)) for (const q of [a.a, a.b]) assert.ok(Math.abs(Math.hypot(d.pts[q].x - d.pts[a.c].x, d.pts[q].y - d.pts[a.c].y) - a.r) < 1e-6);
});
t('matriz circular de arcos elípticos: el centro se deja arrastrar y los extremos siguen sobre la curva', () => {
  const d = newDoc(), c = addPoint(d, 0, 0), at = (x) => addPoint(d, 20 * Math.cos(x), 8 * Math.sin(x));
  const el = addEllipse(d, c, addPoint(d, 20, 0), addPoint(d, 0, 8), {}, at(0.4), at(1.2));
  assert.ok(circularArray(d, [{ k: 'el', id: el }], { c: { x: 0, y: 0 }, cid: c, step: Math.PI / 2, n: 4, link: true }).ok);
  assert.equal(solve(d, []).ok, true);
  for (let i = 1; i <= 10; i++) assert.equal(solve(d, [{ id: c, x: 0.7 * i, y: -0.4 * i }]).ok, true, 'paso ' + i);
  assert.ok(Math.hypot(d.pts[c].x - 7, d.pts[c].y + 4) < 0.05, 'el centro llega: ' + d.pts[c].x + ',' + d.pts[c].y);
  for (const e of Object.values(d.ellipses)) {
    const C = d.pts[e.c], A = d.pts[e.a], B = d.pts[e.b], ra = Math.hypot(A.x - C.x, A.y - C.y), rb = Math.hypot(B.x - C.x, B.y - C.y), ux = (A.x - C.x) / ra, uy = (A.y - C.y) / ra;
    for (const i of [e.p1, e.p2]) { const P = d.pts[i], x = (P.x - C.x) * ux + (P.y - C.y) * uy, y = -(P.x - C.x) * uy + (P.y - C.y) * ux; assert.ok(Math.abs(Math.hypot(x / ra, y / rb) - 1) < 1e-6); }
  }
});
console.log(`symdrag: ${passed} ok`);
