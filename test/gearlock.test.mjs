// Engranajes y cremalleras trabados por un punto fijo: el arrastre se rechaza entero en vez de girar solo una rueda o romper una coincidencia.
import assert from 'node:assert/strict';
import { initSolver, solve, beginSession, endSession, whyStuck, failCulprits, onSolverAbort } from '../src/solver.js';
import { newDoc, addPoint, addLine, addCircle, addCon } from '../src/model.js';
import { circularArray } from '../src/edit.js';
await initSolver();
let passed = 0; const t = (n, f) => { f(); passed++; console.log('ok  ' + n); };
const R = Math.hypot(24, 32), A0 = Math.atan2(32, 24);
// n ruedas en fila, cada una una linea del centro fijo al borde; coi: la linea llega al centro por una coincidencia
const tren = (n, coi) => {
  const d = newDoc(), w = Array.from({ length: n }, (_, i) => {
    const x = 100 * i, c = addPoint(d, x, 0), e = addPoint(d, x + 24, 32); d.pts[c].fixed = true; addCircle(d, c, R, {});
    let s = c; if (coi) { s = addPoint(d, x, 0); addCon(d, { t: 'COI', refs: [s, c] }); }
    const l = addLine(d, s, e, {}); addCon(d, { t: 'DIST', refs: [s, e], v: R }); return { c, s, e, l };
  });
  for (let i = 1; i < n; i++) addCon(d, { t: 'GEAR', refs: [w[i - 1].l, w[i].l], ratio: -1, a0: [A0, A0], cur: [A0, A0] });
  return { d, w };
};
const giro = (d, w, g) => { const p = d.pts[w.e], c = d.pts[w.c], a = Math.atan2(p.y - c.y, p.x - c.x) + (g * Math.PI) / 180; return [{ id: w.e, x: c.x + R * Math.cos(a), y: c.y + R * Math.sin(a) }]; };
const pos = (d) => JSON.stringify(Object.values(d.pts).map((p) => [p.x, p.y]));
// como la app: con sesion de arrastre (solo se resuelve lo conectado) y sin ella
const modos = (d, f) => { for (const s of [false, true]) { const e = structuredClone(d); if (s) beginSession(e, true); try { f(e, s ? 'con sesión' : 'sin sesión'); } finally { endSession(); } } };

t('con una rueda fija no gira ninguna, y nada se rompe', () => {
  for (const n of [2, 3]) for (const coi of [false, true]) {
    const { d, w } = tren(n, coi); d.pts[w[0].e].fixed = true; assert.equal(solve(d, []).ok, true);
    modos(d, (e, m) => { const a = pos(e); for (const g of [5, 40, -90]) assert.equal(solve(e, giro(e, w[n - 1], g)).ok, false, `${n} ruedas ${m} ${g}°`); assert.equal(pos(e), a); assert.equal(solve(e, []).ok, true); });
  }
});
t('tampoco se cuela poco a poco, con pasos muy pequeños', () => {
  const { d, w } = tren(2, false); d.pts[w[0].e].fixed = true;
  modos(d, (e, m) => { for (let i = 0; i < 50; i++) solve(e, giro(e, w[1], 0.001)); assert.ok(Math.hypot(e.pts[w[1].e].x - 124, e.pts[w[1].e].y - 32) < 1e-3, m); });
});
t('sin trabar, el tren gira con su razón', () => {
  for (const coi of [false, true]) { const { d, w } = tren(3, coi); modos(d, (e, m) => {
    for (let i = 0; i < 5; i++) assert.equal(solve(e, giro(e, w[2], 10)).ok, true, m);
    const ang = (k) => (Math.atan2(e.pts[w[k].e].y, e.pts[w[k].e].x - 100 * k) * 180) / Math.PI - (A0 * 180) / Math.PI;
    assert.ok(Math.abs(ang(2) - 50) < 1e-4 && Math.abs(ang(1) + 50) < 1e-4 && Math.abs(ang(0) - 50) < 1e-4, `${m} ${[0, 1, 2].map(ang)}`);
  }); }
});
t('cremallera: con el punto que avanza fijo la rueda no gira; suelto, sí', () => {
  const mk = (fijo) => { const { d, w } = tren(1, false), a = addPoint(d, -90, -40), b = addPoint(d, 90, -40), q = addPoint(d, 0, -40), riel = addLine(d, a, b, {}); d.pts[a].fixed = d.pts[b].fixed = true; d.pts[q].fixed = fijo; addCon(d, { t: 'PONL', refs: [q, riel] }); addCon(d, { t: 'RACK', refs: [w[0].l, q, riel], ratio: 40 }); return { d, w, q }; };
  const f = mk(true); modos(f.d, (e, m) => { const a = pos(e); assert.equal(solve(e, giro(e, f.w[0], 10)).ok, false, m); assert.equal(pos(e), a); }); assert.deepEqual(whyStuck(f.d, giro(f.d, f.w[0], 10), true).pins, [f.q]);
  const s = mk(false); modos(s.d, (e, m) => { assert.equal(solve(e, giro(e, s.w[0], 10)).ok, true, m); assert.ok(Math.abs(e.pts[s.q].x - (40 * 10 * Math.PI) / 180) < 1e-4, m); });
});
t('dice qué punto fijo traba el giro, no el centro de la rueda', () => {
  for (const coi of [false, true]) {
    const { d, w } = tren(3, coi); d.pts[w[0].e].fixed = true; const b = JSON.stringify(d);
    assert.deepEqual(whyStuck(d, giro(d, w[2], 10), true).pins, [w[0].e]); assert.equal(JSON.stringify(d), b, 'no modifica el dibujo');
  }
  const { d, w } = tren(2, true); for (const k of Object.keys(d.cons)) if (d.cons[k].t === 'GEAR') delete d.cons[k]; d.pts[w[0].e].fixed = true;
  assert.equal(whyStuck(d, giro(d, w[1], 10)), null, 'sin engranajes la otra gira');
});
t('buscar la causa no suelta las copias: con cientos, agotaba la memoria del solver', () => {
  const { d, w } = tren(2, false), pts = Array.from({ length: 9 }, (_, i) => addPoint(d, 100 + 20 + i, 5 + i)), sel = [];
  for (let i = 1; i < pts.length; i++) sel.push({ k: 'ln', id: addLine(d, pts[i - 1], pts[i], {}) });
  for (const p of pts) for (const q of [w[1].c, w[1].e]) addCon(d, { t: 'DIST', refs: [p, q], v: Math.hypot(d.pts[p].x - d.pts[q].x, d.pts[p].y - d.pts[q].y) });
  assert.ok(circularArray(d, sel, { c: { x: 100, y: 0 }, cid: w[1].c, step: Math.PI / 20, n: 40, link: true }).ok); d.pts[w[0].e].fixed = true; assert.equal(solve(d, []).ok, true);
  let ab = 0; onSolverAbort(() => { ab++; }); const tg = giro(d, w[1], 5); assert.equal(solve(structuredClone(d), tg).ok, false);
  assert.deepEqual(whyStuck(d, tg, true, 5000).pins, [w[0].e]); failCulprits(d, tg, 300); assert.equal(ab, 0); assert.equal(solve(d, []).ok, true);
});
console.log(`\n${passed} pruebas de engranajes trabados pasaron`);
